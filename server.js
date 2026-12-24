import "dotenv/config";
import crypto from "crypto";
import express from "express";
import path from "path";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 4242;
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2026-03-25.dahlia",
});

const app = express();
let supabaseClient = null;

function hasConfiguredSecretKey() {
  const key = process.env.STRIPE_SECRET_KEY || "";
  return Boolean(key) && key !== "sk_test_...";
}

function hasConfiguredSupabase() {
  const url = process.env.SUPABASE_URL || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return (
    Boolean(url) &&
    url !== "https://your-project-ref.supabase.co" &&
    Boolean(serviceRoleKey) &&
    serviceRoleKey !== "your-service-role-key"
  );
}

function getSupabaseClient() {
  if (!hasConfiguredSupabase()) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return supabaseClient;
}

const LICENSE_KEY_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function generateLicenseKey() {
  const segment = () => {
    let out = "";
    for (let i = 0; i < 4; i++) {
      out += LICENSE_KEY_CHARS[crypto.randomInt(0, LICENSE_KEY_CHARS.length)];
    }
    return out;
  };
  return `OV-${segment()}-${segment()}-${segment()}`;
}

// Register webhook with raw body BEFORE express.json() so signature verification succeeds.
app.post(
  "/api/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
    let event = req.body;

    if (endpointSecret && endpointSecret !== "whsec_...") {
      const signature = req.headers["stripe-signature"];
      try {
        event = stripe.webhooks.constructEvent(
          req.body,
          signature,
          endpointSecret
        );
      } catch (err) {
        console.log("Webhook signature verification failed.", err.message);
        return res.sendStatus(400);
      }
    } else if (Buffer.isBuffer(req.body)) {
      try {
        event = JSON.parse(req.body.toString("utf8"));
      } catch (err) {
        return res.sendStatus(400);
      }
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        console.log("Checkout completed:", session.id);

        const supabase = getSupabaseClient();
        if (!supabase) {
          console.error(
            "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env."
          );
          return res.status(500).json({ error: "Supabase is not configured." });
        }

        const customerEmail = session.customer_details?.email || null;
        let lastError = null;
        let inserted = false;

        for (let attempt = 0; attempt < 3; attempt++) {
          const licenseKey = generateLicenseKey();
          const { error } = await supabase.from("license_keys").upsert(
            {
              license_key: licenseKey,
              status: "active",
              stripe_session_id: session.id,
              customer_email: customerEmail,
            },
            {
              onConflict: "stripe_session_id",
              ignoreDuplicates: true,
            }
          );

          if (!error) {
            inserted = true;
            break;
          }

          lastError = error;
          if (error.code !== "23505") {
            break;
          }
          console.warn(
            `License key collision on attempt ${attempt + 1}, retrying...`
          );
        }

        if (!inserted) {
          console.error(
            "Failed to upsert license key into public.license_keys:",
            lastError?.message || lastError
          );
          return res
            .status(500)
            .json({ error: "Failed to persist license key." });
        }

        if (session.consent?.terms_of_service === "accepted") {
          console.log("Customer accepted terms of service");
        }
        if (session.consent?.promotions === "opt_in") {
          console.log(
            "Customer opted in for promotional emails:",
            customerEmail
          );
        }
        break;
      }
      default:
        console.log("Unhandled event type:", event.type);
    }

    return res.sendStatus(200);
  }
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Explicit static routes so .env, server.js, and package.json are never exposed.
app.get(["/", "/index.html"], (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get(["/return", "/return.html"], (_req, res) => {
  res.sendFile(path.join(__dirname, "return.html"));
});

for (const asset of ["ara1.png", "nate1.jpeg", "pdx_byteworks_logo.jpg"]) {
  app.get(`/${asset}`, (_req, res) => {
    res.sendFile(path.join(__dirname, asset));
  });
}

app.use("/demo", express.static(path.join(__dirname, "demo")));

app.get("/api/config", (_req, res) => {
  res.json({
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
  });
});

app.post("/api/create-checkout-session", async (_req, res) => {
  if (!hasConfiguredSecretKey()) {
    return res.status(500).json({
      error:
        "Stripe secret key is not configured. Set STRIPE_SECRET_KEY in .env (see STRIPE_INTEGRATION_TODO.md).",
    });
  }

  try {
    // TODO: Set mode to "subscription" if selling recurring products.
    const mode = "payment";
    const domain = process.env.DOMAIN || `http://localhost:${PORT}`;

    const sessionParams = {
      ui_mode: "form",
      mode,
      billing_address_collection: "auto",
      phone_number_collection: { enabled: false },
      automatic_tax: { enabled: false },
      submit_type: "auto",
      integration_identifier: "custom_embedded_web_0002",
      return_url: `${domain}/return?session_id={CHECKOUT_SESSION_ID}`,
      line_items: [{ price: "price_...", quantity: 1 }],
    };

    if (mode === "subscription") {
      sessionParams.payment_method_collection = "always";
    }

    const session = await stripe.checkout.sessions.create(sessionParams);
    return res.json({ client_secret: session.client_secret });
  } catch (err) {
    console.error("Failed to create Checkout Session:", err.message);
    return res.status(500).json({
      error: err.message || "Unable to create Checkout Session.",
    });
  }
});

app.get("/api/session-status", async (req, res) => {
  const sessionId = req.query.session_id;
  if (!sessionId || typeof sessionId !== "string") {
    return res.status(400).json({ error: "Missing session_id query parameter." });
  }

  if (!hasConfiguredSecretKey()) {
    return res.status(500).json({
      error:
        "Stripe secret key is not configured. Set STRIPE_SECRET_KEY in .env (see STRIPE_INTEGRATION_TODO.md).",
    });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === "paid") {
      const supabase = getSupabaseClient();
      if (!supabase) {
        return res.status(500).json({
          error:
            "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.",
        });
      }

      const { data: row, error } = await supabase
        .from("license_keys")
        .select("license_key, customer_email")
        .eq("stripe_session_id", session.id)
        .maybeSingle();

      if (error) {
        console.error(
          "Failed to query public.license_keys:",
          error.message || error
        );
        return res.status(500).json({ error: "Unable to look up license key." });
      }

      if (row) {
        return res.json({
          status: "complete",
          licenseKey: row.license_key,
          customerEmail: row.customer_email,
        });
      }

      return res.json({ status: "pending" });
    }

    return res.json({
      status: session.status,
      payment_status: session.payment_status,
      customerEmail: session.customer_details?.email || null,
    });
  } catch (err) {
    console.error("Failed to retrieve Checkout Session:", err.message);
    return res.status(500).json({
      error: err.message || "Unable to retrieve Checkout Session.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
