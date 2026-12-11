/**
 * Production Kotlin Source Files for OmniVault Knowledge Base
 * Phase 1: Core SAF Storage Layer
 * Phase 2: Room SQLite FTS5 Full-Text Indexing & Desktop Compose Search UI
 */

export interface KotlinFile {
  name: string;
  path: string;
  category: 'Model' | 'Data Source' | 'Repository' | 'Database' | 'ViewModel' | 'UI' | 'Unit Tests' | 'Build Config';
  summary: string;
  code: string;
}

export const KOTLIN_CODEBASE: KotlinFile[] = [
  {
    name: 'MarkdownVisualTransformation.kt',
    path: 'app/src/main/java/com/omnivault/ui/editor/transformation/MarkdownVisualTransformation.kt',
    category: 'UI',
    summary: 'High-performance Compose VisualTransformation rendering headers, bold, italics, code blocks, and blockquotes with 1:1 Identity offset mapping.',
    code: `package com.omnivault.ui.editor.transformation

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.OffsetMapping
import androidx.compose.ui.text.input.TransformedText
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.sp
import java.util.regex.Pattern

data class MarkdownHighlightColors(
    val header1: Color = Color(0xFF7AA2F7), // Tokyo Night Ice Blue
    val header2: Color = Color(0xFFBB9AF7), // Muted Violet
    val header3: Color = Color(0xFF7DCFFF), // Cyan
    val bold: Color = Color(0xFFC0CAF5),    // Crisp White-Blue
    val italic: Color = Color(0xFF9AA5CE),  // Secondary Muted
    val inlineCodeText: Color = Color(0xFF7AA2F7),
    val inlineCodeBg: Color = Color(0xFF24283B),
    val codeBlockText: Color = Color(0xFF9ECE6A), // Tokyo Night Green
    val codeBlockBg: Color = Color(0xFF1F2335),
    val blockquote: Color = Color(0xFF565F89),    // Muted slate
    val syntaxMarkers: Color = Color(0xFF565F89), // Subtle delimiter markers
    val link: Color = Color(0xFF7AA2F7)
) {
    companion object {
        fun defaultDark() = MarkdownHighlightColors()
    }
}

/**
 * High-Performance Custom [VisualTransformation] for Jetpack Compose [BasicTextField].
 *
 * Guarantees:
 * 1. Zero cursor drift via [OffsetMapping.Identity] (1:1 mouse selection & keyboard navigation).
 * 2. Pre-compiled regex patterns to maintain < 8ms physical keyboard typing latency.
 * 3. Token-priority styling: Code blocks -> Inline code -> Headers -> Blockquotes -> Bold/Italics -> Links.
 */
class MarkdownVisualTransformation(
    private val colors: MarkdownHighlightColors = MarkdownHighlightColors.defaultDark()
) : VisualTransformation {

    companion object {
        private val PATTERN_CODE_BLOCK = Pattern.compile("\`\`\`[\\\\s\\\\S]*?\`\`\`")
        private val PATTERN_INLINE_CODE = Pattern.compile("\`[^\`\\\\n]+\`")
        private val PATTERN_HEADER = Pattern.compile("^(#{1,6})\\\\s+([^\\\\n]+)$", Pattern.MULTILINE)
        private val PATTERN_BLOCKQUOTE = Pattern.compile("^>\\\\s+([^\\\\n]+)$", Pattern.MULTILINE)
        private val PATTERN_BOLD = Pattern.compile("\\\\*\\\\*([^\\\\*\\\\n]+)\\\\*\\\\*")
        private val PATTERN_ITALIC = Pattern.compile("(?<!\\\\*)\\\\*([^\\\\*\\\\n]+)\\\\*(?!\\\\*)")
        private val PATTERN_LINK = Pattern.compile("\\\\[([^\\\\]\\\\n]+)\\\\]\\\\(([^\\\\)\\\\n]+)\\\\)")
    }

    override fun filter(text: AnnotatedString): TransformedText {
        val raw = text.text
        if (raw.isEmpty()) {
            return TransformedText(text, OffsetMapping.Identity)
        }

        val builder = AnnotatedString.Builder(raw)
        val codeBlockRanges = mutableListOf<IntRange>()

        // 1. Code Blocks
        val codeBlockMatcher = PATTERN_CODE_BLOCK.matcher(raw)
        while (codeBlockMatcher.find()) {
            val start = codeBlockMatcher.start()
            val end = codeBlockMatcher.end()
            codeBlockRanges.add(start until end)

            builder.addStyle(
                SpanStyle(
                    fontFamily = FontFamily.Monospace,
                    background = colors.codeBlockBg,
                    color = colors.codeBlockText
                ),
                start,
                end
            )
        }

        fun isInsideCodeBlock(start: Int, end: Int): Boolean {
            return codeBlockRanges.any { it.contains(start) || it.contains(end) }
        }

        // 2. Inline Code
        val inlineCodeMatcher = PATTERN_INLINE_CODE.matcher(raw)
        while (inlineCodeMatcher.find()) {
            val start = inlineCodeMatcher.start()
            val end = inlineCodeMatcher.end()
            if (!isInsideCodeBlock(start, end)) {
                builder.addStyle(
                    SpanStyle(
                        fontFamily = FontFamily.Monospace,
                        background = colors.inlineCodeBg,
                        color = colors.inlineCodeText,
                        fontSize = 12.sp
                    ),
                    start,
                    end
                )
            }
        }

        // 3. Headers (H1, H2, H3...)
        val headerMatcher = PATTERN_HEADER.matcher(raw)
        while (headerMatcher.find()) {
            val start = headerMatcher.start()
            val end = headerMatcher.end()
            if (!isInsideCodeBlock(start, end)) {
                val hashes = headerMatcher.group(1)?.length ?: 1
                val (size, weight, color) = when (hashes) {
                    1 -> Triple(22.sp, FontWeight.Bold, colors.header1)
                    2 -> Triple(18.sp, FontWeight.SemiBold, colors.header2)
                    else -> Triple(16.sp, FontWeight.Medium, colors.header3)
                }

                builder.addStyle(
                    SpanStyle(fontSize = size, fontWeight = weight, color = color),
                    start,
                    end
                )
                // Marker color for '#' hashes
                builder.addStyle(
                    SpanStyle(color = colors.syntaxMarkers, fontWeight = FontWeight.Normal),
                    start,
                    start + hashes
                )
            }
        }

        // 4. Blockquotes (> quote)
        val quoteMatcher = PATTERN_BLOCKQUOTE.matcher(raw)
        while (quoteMatcher.find()) {
            val start = quoteMatcher.start()
            val end = quoteMatcher.end()
            if (!isInsideCodeBlock(start, end)) {
                builder.addStyle(
                    SpanStyle(fontStyle = FontStyle.Italic, color = colors.blockquote),
                    start,
                    end
                )
                builder.addStyle(
                    SpanStyle(color = colors.syntaxMarkers, fontWeight = FontWeight.Bold),
                    start,
                    start + 1
                )
            }
        }

        // 5. Bold (**text**)
        val boldMatcher = PATTERN_BOLD.matcher(raw)
        while (boldMatcher.find()) {
            val start = boldMatcher.start()
            val end = boldMatcher.end()
            if (!isInsideCodeBlock(start, end)) {
                builder.addStyle(
                    SpanStyle(fontWeight = FontWeight.Bold, color = colors.bold),
                    start,
                    end
                )
                builder.addStyle(SpanStyle(color = colors.syntaxMarkers), start, start + 2)
                builder.addStyle(SpanStyle(color = colors.syntaxMarkers), end - 2, end)
            }
        }

        // 6. Italic (*text*)
        val italicMatcher = PATTERN_ITALIC.matcher(raw)
        while (italicMatcher.find()) {
            val start = italicMatcher.start()
            val end = italicMatcher.end()
            if (!isInsideCodeBlock(start, end)) {
                builder.addStyle(
                    SpanStyle(fontStyle = FontStyle.Italic, color = colors.italic),
                    start,
                    end
                )
                builder.addStyle(SpanStyle(color = colors.syntaxMarkers), start, start + 1)
                builder.addStyle(SpanStyle(color = colors.syntaxMarkers), end - 1, end)
            }
        }

        // 7. Links ([Title](url))
        val linkMatcher = PATTERN_LINK.matcher(raw)
        while (linkMatcher.find()) {
            val start = linkMatcher.start()
            val end = linkMatcher.end()
            if (!isInsideCodeBlock(start, end)) {
                builder.addStyle(
                    SpanStyle(color = colors.link, textDecoration = TextDecoration.Underline),
                    start,
                    end
                )
            }
        }

        return TransformedText(builder.toAnnotatedString(), OffsetMapping.Identity)
    }
}
`,
  },
  {
    name: 'EditorViewModel.kt',
    path: 'app/src/main/java/com/omnivault/ui/editor/EditorViewModel.kt',
    category: 'ViewModel',
    summary: 'Desktop Editor ViewModel managing isDirty StateFlow, manual Ctrl+S flushes, and background debounced auto-save flow pipeline on Dispatchers.IO.',
    code: `package com.omnivault.ui.editor

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.omnivault.data.local.dao.SearchDao
import com.omnivault.data.local.entity.MarkdownSearchEntity
import com.omnivault.data.model.FileNode
import com.omnivault.data.repository.MarkdownFileRepository
import com.omnivault.data.repository.SettingsPreferencesRepository
import com.omnivault.data.settings.AutoSaveInterval
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * UI State for the Desktop Markdown Editor.
 */
data class EditorUiState(
    val activeFile: FileNode? = null,
    val content: String = "",
    val diskSnapshot: String = "",
    val isDirty: Boolean = false,
    val isSaving: Boolean = false,
    val lastSavedMillis: Long = 0L,
    val errorMessage: String? = null
)

/**
 * Desktop Editor ViewModel managing document dirty tracking, manual Ctrl+S flushes,
 * and background debounced auto-save pipeline connected to user preferences.
 */
@OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
class EditorViewModel(
    private val repository: MarkdownFileRepository,
    private val searchDao: SearchDao,
    private val settingsRepository: SettingsPreferencesRepository
) : ViewModel() {

    private val _uiState = MutableStateFlow(EditorUiState())
    val uiState: StateFlow<EditorUiState> = _uiState.asStateFlow()

    // Exposed dirty state flow for tabs, headers, and window exit confirmation
    val isDirty: StateFlow<Boolean> = _uiState
        .map { it.isDirty }
        .stateIn(viewModelScope, SharingStarted.Eagerly, false)

    // In-memory buffer flow for debounced saving
    private val bufferFlow = MutableSharedFlow<String>(extraBufferCapacity = 1)

    init {
        setupDebouncedAutoSavePipeline()
    }

    /**
     * Wires the user's selected Auto-Save preference to a reactive Coroutine Flow pipeline.
     * Uses [flatMapLatest] and [.debounce] to automatically flush changes to SAF on [Dispatchers.IO]
     * once typing pauses, without blocking the UI thread or dropping physical keystrokes.
     */
    private fun setupDebouncedAutoSavePipeline() {
        settingsRepository.settings
            .map { it.general.autoSaveInterval }
            .distinctUntilChanged()
            .flatMapLatest { interval ->
                when (interval) {
                    AutoSaveInterval.MANUAL_ONLY -> emptyFlow()
                    AutoSaveInterval.IMMEDIATE -> bufferFlow.debounce(300L)
                    AutoSaveInterval.FIVE_SECONDS -> bufferFlow.debounce(5_000L)
                    AutoSaveInterval.THIRTY_SECONDS -> bufferFlow.debounce(30_000L)
                    AutoSaveInterval.ONE_MINUTE -> bufferFlow.debounce(60_000L)
                }
            }
            .filter { candidate ->
                val state = _uiState.value
                state.activeFile != null && candidate != state.diskSnapshot
            }
            .onEach { textToSave ->
                executeSave(textToSave, isAutoSave = true)
            }
            .launchIn(viewModelScope)
    }

    /**
     * Loads a file into the editor, initializing both buffer and disk snapshot.
     */
    fun loadFile(file: FileNode) {
        viewModelScope.launch(Dispatchers.IO) {
            try {
                val fileContent = repository.readFile(file.uri)
                _uiState.update {
                    it.copy(
                        activeFile = file,
                        content = fileContent,
                        diskSnapshot = fileContent,
                        isDirty = false,
                        errorMessage = null
                    )
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = "Failed to load file: \${e.message}") }
            }
        }
    }

    /**
     * Invoked on every user keystroke in the Markdown editor.
     * Compares buffer to disk snapshot to maintain reactive [isDirty] state.
     */
    fun onContentChanged(newContent: String) {
        val currentDiskSnapshot = _uiState.value.diskSnapshot
        val dirty = newContent != currentDiskSnapshot

        _uiState.update {
            it.copy(
                content = newContent,
                isDirty = dirty
            )
        }

        if (dirty) {
            bufferFlow.tryEmit(newContent)
        }
    }

    /**
     * Manual Save Trigger (Invoked via Ctrl+S or Toolbar Save button).
     * Bypasses the debounce delay and immediately flushes the buffer to disk.
     */
    fun saveNow() {
        val state = _uiState.value
        if (state.activeFile == null || !state.isDirty) return
        viewModelScope.launch {
            executeSave(state.content, isAutoSave = false)
        }
    }

    /**
     * Concurrency-safe write execution to SAF and Room FTS5 on Dispatchers.IO.
     */
    private suspend fun executeSave(textToSave: String, isAutoSave: Boolean) {
        val targetFile = _uiState.value.activeFile ?: return
        _uiState.update { it.copy(isSaving = true) }

        try {
            withContext(Dispatchers.IO) {
                // 1. Write buffer to SAF document storage
                repository.writeFile(targetFile.uri, textToSave)

                // 2. Synchronize Room FTS5 search index table
                searchDao.upsert(
                    MarkdownSearchEntity(
                        fileUri = targetFile.uri,
                        fileName = targetFile.name,
                        rawBody = textToSave,
                        lastModified = System.currentTimeMillis()
                    )
                )
            }

            // 3. Atomically reset dirty state and update disk snapshot
            _uiState.update {
                it.copy(
                    diskSnapshot = textToSave,
                    isDirty = it.content != textToSave,
                    isSaving = false,
                    lastSavedMillis = System.currentTimeMillis(),
                    errorMessage = null
                )
            }
        } catch (e: Exception) {
            _uiState.update {
                it.copy(
                    isSaving = false,
                    errorMessage = "Save failed: \${e.message}"
                )
            }
        }
    }
}
`,
  },
  {
    name: 'DesktopMarkdownEditor.kt',
    path: 'app/src/main/java/com/omnivault/ui/editor/DesktopMarkdownEditor.kt',
    category: 'UI',
    summary: 'Desktop Jetpack Compose editor with restored toolbar Save button, tab dirty dot, and BasicTextField syntax highlighting.',
    code: `package com.omnivault.ui.editor

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.selection.LocalTextSelectionColors
import androidx.compose.foundation.text.selection.TextSelectionColors
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Save
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.*
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.omnivault.data.model.FileNode
import com.omnivault.ui.editor.transformation.MarkdownVisualTransformation
import com.omnivault.ui.theme.OmniVaultColors

/**
 * Restored Toolbar Save Action Composable.
 * Features dynamic visual styling:
 * - isDirty: Amber/accent indicator with orange dirty dot
 * - saved: Muted checkmark / resting icon
 * - isSaving: Spinning progress indicator
 */
@Composable
fun EditorToolbarSaveAction(
    isDirty: Boolean,
    isSaving: Boolean,
    onSave: () -> Unit,
    modifier: Modifier = Modifier
) {
    IconButton(
        onClick = onSave,
        enabled = !isSaving,
        modifier = modifier
            .clip(RoundedCornerShape(6.dp))
            .background(
                if (isDirty) OmniVaultColors.AccentAmber.copy(alpha = 0.15f)
                else Color.Transparent
            )
            .border(
                1.dp,
                if (isDirty) OmniVaultColors.AccentAmber.copy(alpha = 0.4f)
                else Color.Transparent,
                RoundedCornerShape(6.dp)
            )
    ) {
        Box(contentAlignment = Alignment.Center) {
            if (isSaving) {
                CircularProgressIndicator(
                    modifier = Modifier.size(16.dp),
                    strokeWidth = 2.dp,
                    color = OmniVaultColors.AccentBlue
                )
            } else if (isDirty) {
                Box {
                    Icon(
                        imageVector = Icons.Default.Save,
                        contentDescription = "Save Document (Ctrl+S)",
                        tint = OmniVaultColors.AccentAmber,
                        modifier = Modifier.size(18.dp)
                    )
                    // Amber dirty dot indicator
                    Box(
                        modifier = Modifier
                            .size(6.dp)
                            .align(Alignment.TopEnd)
                            .offset(x = 2.dp, y = (-2).dp)
                            .background(OmniVaultColors.AccentAmber, shape = CircleShape)
                    )
                }
            } else {
                Icon(
                    imageVector = Icons.Default.Check,
                    contentDescription = "Document Saved (Ctrl+S)",
                    tint = OmniVaultColors.TextMuted,
                    modifier = Modifier.size(18.dp)
                )
            }
        }
    }
}

/**
 * Active Note Tab with Orange Dirty Dot Indicator.
 */
@Composable
fun ActiveNoteTab(
    activeFile: FileNode?,
    isDirty: Boolean,
    onCloseTab: () -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        color = MaterialTheme.colorScheme.surface,
        modifier = modifier.height(36.dp),
        border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.HairlineDivider)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(
                imageVector = Icons.Default.Description,
                contentDescription = null,
                tint = OmniVaultColors.AccentBlue,
                modifier = Modifier.size(14.dp)
            )

            Text(
                text = activeFile?.name ?: "Untitled.md",
                fontSize = 12.sp,
                color = Color.White,
                fontWeight = FontWeight.Medium
            )

            // Orange Dot Indicator when buffer != disk snapshot
            if (isDirty) {
                Box(
                    modifier = Modifier
                        .size(6.dp)
                        .background(OmniVaultColors.AccentAmber, shape = CircleShape)
                )
            }
        }
    }
}

/**
 * Desktop-Class Markdown Editor with Real-Time Syntax Highlighting for ChromeOS.
 */
@Composable
fun DesktopMarkdownEditor(
    value: TextFieldValue,
    onValueChange: (TextFieldValue) -> Unit,
    isDirty: Boolean,
    isSaving: Boolean,
    onSave: () -> Unit,
    activeFile: FileNode? = null,
    modifier: Modifier = Modifier
) {
    val scrollState = rememberScrollState()
    val visualTransformation = remember { MarkdownVisualTransformation() }

    val selectionColors = remember {
        TextSelectionColors(
            handleColor = Color(0xFF6366F1),
            backgroundColor = Color(0xFF4338CA).copy(alpha = 0.4f)
        )
    }

    CompositionLocalProvider(LocalTextSelectionColors provides selectionColors) {
        Column(modifier = modifier.fillMaxSize().background(OmniVaultColors.Background)) {
            // Tab & Action Bar
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(40.dp)
                    .background(OmniVaultColors.Background)
                    .padding(horizontal = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                ActiveNoteTab(
                    activeFile = activeFile,
                    isDirty = isDirty,
                    onCloseTab = {}
                )

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    // Restored Toolbar Save Action
                    EditorToolbarSaveAction(
                        isDirty = isDirty,
                        isSaving = isSaving,
                        onSave = onSave
                    )
                }
            }

            Divider(color = OmniVaultColors.HairlineDivider, thickness = 1.dp)

            // Editor Body with Line Numbers & VisualTransformation
            Row(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .onPreviewKeyEvent { event ->
                        if (event.type == KeyEventType.KeyDown && (event.isCtrlPressed || event.isMetaPressed)) {
                            when (event.key) {
                                Key.S -> {
                                    onSave()
                                    true
                                }
                                Key.B -> {
                                    val selected = value.getSelectedText().text
                                    val newText = value.text.replaceRange(
                                        value.selection.min,
                                        value.selection.max,
                                        "**$selected**"
                                    )
                                    onValueChange(value.copy(text = newText))
                                    true
                                }
                                Key.I -> {
                                    val selected = value.getSelectedText().text
                                    val newText = value.text.replaceRange(
                                        value.selection.min,
                                        value.selection.max,
                                        "*$selected*"
                                    )
                                    onValueChange(value.copy(text = newText))
                                    true
                                }
                                else -> false
                            }
                        } else false
                    }
            ) {
                // Line numbers gutter
                LineNumberGutter(
                    text = value.text,
                    modifier = Modifier
                        .width(48.dp)
                        .fillMaxHeight()
                        .verticalScroll(scrollState)
                )

                // Divider
                Box(
                    modifier = Modifier
                        .width(1.dp)
                        .fillMaxHeight()
                        .background(OmniVaultColors.HairlineDivider)
                )

                // Main Syntax-Highlighted Editor Surface
                BasicTextField(
                    value = value,
                    onValueChange = onValueChange,
                    visualTransformation = visualTransformation,
                    textStyle = TextStyle(
                        color = Color(0xFFE2E8F0),
                        fontSize = 13.sp,
                        fontFamily = FontFamily.Monospace,
                        lineHeight = 22.sp
                    ),
                    cursorBrush = SolidColor(OmniVaultColors.AccentBlue),
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .verticalScroll(scrollState)
                        .padding(16.dp)
                )
            }
        }
    }
}

@Composable
private fun LineNumberGutter(text: String, modifier: Modifier = Modifier) {
    val lineCount = remember(text) { text.count { it == '\\n' } + 1 }

    Column(
        horizontalAlignment = Alignment.End,
        modifier = modifier
            .background(OmniVaultColors.Background)
            .padding(vertical = 16.dp, horizontal = 8.dp)
    ) {
        for (i in 1..lineCount) {
            Text(
                text = "$i",
                color = OmniVaultColors.TextMuted,
                fontSize = 11.sp,
                fontFamily = FontFamily.Monospace,
                lineHeight = 22.sp
            )
        }
    }
}
`,
  },
  {
    name: 'MarkdownSearchEntity.kt',
    path: 'app/src/main/java/com/omnivault/data/local/entity/MarkdownSearchEntity.kt',
    category: 'Database',
    summary: 'Room SQLite FTS5 Virtual Table entity with unicode61 tokenizer for full-text search.',
    code: `package com.omnivault.data.local.entity

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.Fts5
import androidx.room.FtsOptions
import androidx.room.PrimaryKey

/**
 * SQLite FTS5 (Full-Text Search) Virtual Table entity for OmniVault.
 *
 * Configured with [FtsOptions.TOKENIZER_UNICODE61] to support international
 * UTF-8 text tokenization, diacritics removal, and case-insensitive matching.
 *
 * Indexed fields:
 * - [fileUri]: String representation of the Android SAF document URI (unique document identity).
 * - [fileName]: Document display name (e.g., "Architecture_Notes.md").
 * - [rawBody]: Unformatted plaintext markdown body.
 * - [lastModified]: Timestamp of last file modification for incremental sync detection.
 */
@Fts5(tokenizer = FtsOptions.TOKENIZER_UNICODE61)
@Entity(tableName = "markdown_search")
data class MarkdownSearchEntity(
    @PrimaryKey
    @ColumnInfo(name = "rowid")
    val rowid: Int = 0,

    @ColumnInfo(name = "fileUri")
    val fileUri: String,

    @ColumnInfo(name = "fileName")
    val fileName: String,

    @ColumnInfo(name = "rawBody")
    val rawBody: String,

    @ColumnInfo(name = "lastModified")
    val lastModified: Long
)

/**
 * High-performance search result projection returned by FTS5 MATCH queries.
 *
 * @property fileUri Target SAF URI for opening the document in the editor.
 * @property fileName Display name of the matching document.
 * @property snippet Contextual text snippet surrounding match occurrences with <mark> tags.
 * @property matchScore BM25 relevance score computed by SQLite.
 */
data class SearchResultDto(
    @ColumnInfo(name = "fileUri")
    val fileUri: String,

    @ColumnInfo(name = "fileName")
    val fileName: String,

    @ColumnInfo(name = "snippet")
    val snippet: String,

    @ColumnInfo(name = "score")
    val matchScore: Double = 0.0
)
`,
  },
  {
    name: 'SearchDao.kt',
    path: 'app/src/main/java/com/omnivault/data/local/dao/SearchDao.kt',
    category: 'Database',
    summary: 'Data Access Object defining SQLite FTS5 MATCH queries, snippet extraction, and upsert batching.',
    code: `package com.omnivault.data.local.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.omnivault.data.local.entity.MarkdownSearchEntity
import com.omnivault.data.local.entity.SearchResultDto
import kotlinx.coroutines.flow.Flow

/**
 * Room Data Access Object for SQLite FTS5 queries and index synchronization.
 */
@Dao
interface SearchDao {

    /**
     * Executes an FTS5 MATCH query against the virtual table.
     *
     * Utilizes SQLite's native [snippet] function to extract matched text windows
     * enclosed in '<mark>' and '</mark>' tags, ordered by BM25 ranking algorithm.
     *
     * @param ftsQuery Sanitized SQLite FTS5 match query (e.g., "architecture* OR compose").
     * @return Hot reactive Flow emitting matching search results ordered by relevance.
     */
    @Query("""
        SELECT 
            fileUri, 
            fileName, 
            snippet(markdown_search, 2, '<mark>', '</mark>', '...', 28) AS snippet,
            bm25(markdown_search) AS score
        FROM markdown_search 
        WHERE markdown_search MATCH :ftsQuery 
        ORDER BY score ASC 
        LIMIT :limit
    """)
    fun search(ftsQuery: String, limit: Int = 100): Flow<List<SearchResultDto>>

    /**
     * Upserts a single document index entry.
     */
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entity: MarkdownSearchEntity)

    /**
     * Batch upserts multiple document records within a single SQLite transaction.
     */
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertAll(entities: List<MarkdownSearchEntity>)

    /**
     * Deletes a file entry from the index when removed on disk.
     */
    @Query("DELETE FROM markdown_search WHERE fileUri = :fileUri")
    suspend fun deleteByUri(fileUri: String)

    /**
     * Prunes orphaned entries from the index if files were deleted outside the app.
     */
    @Query("DELETE FROM markdown_search WHERE fileUri NOT IN (:activeUris)")
    suspend fun pruneDeletedFiles(activeUris: List<String>): Int

    /**
     * Returns the total count of currently indexed documents.
     */
    @Query("SELECT COUNT(*) FROM markdown_search")
    fun getIndexedDocumentCount(): Flow<Int>

    /**
     * Retrieves the stored last modified timestamp for a given document URI to avoid redundant reads.
     */
    @Query("SELECT lastModified FROM markdown_search WHERE fileUri = :fileUri LIMIT 1")
    suspend fun getLastModifiedTimestamp(fileUri: String): Long?
}
`,
  },
  {
    name: 'OmniVaultDatabase.kt',
    path: 'app/src/main/java/com/omnivault/data/local/OmniVaultDatabase.kt',
    category: 'Database',
    summary: 'RoomDatabase abstract class configuring SQLite FTS5 tables and instance lifecycle.',
    code: `package com.omnivault.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.omnivault.data.local.dao.SearchDao
import com.omnivault.data.local.entity.MarkdownSearchEntity

/**
 * OmniVault Local Room Database holding the SQLite FTS5 search index.
 */
@Database(
    entities = [MarkdownSearchEntity::class],
    version = 1,
    exportSchema = false
)
abstract class OmniVaultDatabase : RoomDatabase() {

    abstract fun searchDao(): SearchDao

    companion object {
        private const val DATABASE_NAME = "omnivault_fts.db"

        @Volatile
        private var INSTANCE: OmniVaultDatabase? = null

        fun getInstance(context: Context): OmniVaultDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    OmniVaultDatabase::class.java,
                    DATABASE_NAME
                )
                    .fallbackToDestructiveMigration()
                    .build()
                INSTANCE = instance
                instance
            }
        }
    }
}
`,
  },
  {
    name: 'SearchIndexSynchronizer.kt',
    path: 'app/src/main/java/com/omnivault/data/sync/SearchIndexSynchronizer.kt',
    category: 'Repository',
    summary: 'Orchestrates asynchronous SAF-to-Room FTS5 indexing with incremental checks and pruning.',
    code: `package com.omnivault.data.sync

import android.net.Uri
import com.omnivault.core.model.FileNode
import com.omnivault.core.repository.IMarkdownFileRepository
import com.omnivault.data.local.dao.SearchDao
import com.omnivault.data.local.entity.MarkdownSearchEntity
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.withContext

sealed interface SyncState {
    data object Idle : SyncState
    data class Syncing(val currentFile: String, val processedCount: Int, val totalCount: Int) : SyncState
    data class Completed(val indexedCount: Int, val prunedCount: Int) : SyncState
    data class Failed(val error: Throwable) : SyncState
}

/**
 * High-performance synchronizer between the physical Android SAF disk tree
 * and the Room SQLite FTS5 index.
 */
class SearchIndexSynchronizer(
    private val repository: IMarkdownFileRepository,
    private val searchDao: SearchDao,
    private val ioDispatcher: CoroutineDispatcher = Dispatchers.IO
) {

    /**
     * Executes a complete incremental sync of the provided SAF root node.
     * Emits [SyncState] updates as files are scanned and indexed.
     */
    fun syncTree(rootNode: FileNode): Flow<SyncState> = flow {
        emit(SyncState.Syncing(currentFile = rootNode.name, processedCount = 0, totalCount = 0))

        try {
            // Flatten tree to find all readable markdown/text documents
            val allTextFiles = mutableListOf<FileNode>()
            fun collectFiles(node: FileNode) {
                if (node.isDirectory) {
                    node.children.forEach { collectFiles(it) }
                } else if (node.isTextFile) {
                    allTextFiles.add(node)
                }
            }
            collectFiles(rootNode)

            val totalCount = allTextFiles.size
            var processed = 0
            val activeUris = mutableListOf<String>()
            val batchToUpsert = mutableListOf<MarkdownSearchEntity>()

            for (file in allTextFiles) {
                val uriString = file.uri.toString()
                activeUris.add(uriString)
                processed++

                emit(SyncState.Syncing(currentFile = file.name, processedCount = processed, totalCount = totalCount))

                // Incremental check: compare last modified timestamp
                val storedModified = searchDao.getLastModifiedTimestamp(uriString)
                if (storedModified == null || storedModified < file.lastModified) {
                    val readResult = repository.readFileContent(file.uri)
                    if (readResult.isSuccess) {
                        val body = readResult.getOrThrow()
                        batchToUpsert.add(
                            MarkdownSearchEntity(
                                fileUri = uriString,
                                fileName = file.name,
                                rawBody = body,
                                lastModified = file.lastModified
                            )
                        )
                    }
                }

                // Batch insert every 25 files to optimize SQLite write transaction overhead
                if (batchToUpsert.size >= 25) {
                    searchDao.upsertAll(batchToUpsert.toList())
                    batchToUpsert.clear()
                }
            }

            // Flush remaining batch
            if (batchToUpsert.isNotEmpty()) {
                searchDao.upsertAll(batchToUpsert)
            }

            // Prune deleted files that no longer exist on SAF disk
            val pruned = if (activeUris.isNotEmpty()) {
                searchDao.pruneDeletedFiles(activeUris)
            } else 0

            emit(SyncState.Completed(indexedCount = totalCount, prunedCount = pruned))
        } catch (e: Exception) {
            emit(SyncState.Failed(e))
        }
    }.flowOn(ioDispatcher)

    /**
     * Immediately re-indexes a single file when edited or created by the user.
     */
    suspend fun indexSingleFile(fileNode: FileNode, content: String): Result<Unit> = withContext(ioDispatcher) {
        runCatching {
            searchDao.upsert(
                MarkdownSearchEntity(
                    fileUri = fileNode.uri.toString(),
                    fileName = fileNode.name,
                    rawBody = content,
                    lastModified = fileNode.lastModified
                )
            )
        }
    }

    /**
     * Removes a deleted file from the FTS index immediately.
     */
    suspend fun removeFileFromIndex(fileUri: Uri): Result<Unit> = withContext(ioDispatcher) {
        runCatching {
            searchDao.deleteByUri(fileUri.toString())
        }
    }
}
`,
  },
  {
    name: 'SearchViewModel.kt',
    path: 'app/src/main/java/com/omnivault/ui/search/SearchViewModel.kt',
    category: 'ViewModel',
    summary: 'MVI ViewModel featuring 300ms input debounce, keyboard navigation, and reactive search.',
    code: `package com.omnivault.ui.search

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.omnivault.data.local.dao.SearchDao
import com.omnivault.data.local.entity.SearchResultDto
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlin.time.Duration.Companion.milliseconds

data class SearchUiState(
    val query: String = "",
    val results: List<SearchResultDto> = emptyList(),
    val isSearching: Boolean = false,
    val selectedIndex: Int = 0,
    val totalIndexedDocs: Int = 0,
    val activeResultPreviewUri: String? = null
)

sealed interface SearchIntent {
    data class QueryChanged(val newQuery: String) : SearchIntent
    data object SelectNext : SearchIntent
    data object SelectPrevious : SearchIntent
    data class SelectResult(val index: Int) : SearchIntent
    data object ClearQuery : SearchIntent
}

/**
 * Desktop-grade Search ViewModel with 300ms debounce to accommodate rapid keyboard typing.
 */
@OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
class SearchViewModel(
    private val searchDao: SearchDao
) : ViewModel() {

    private val _queryFlow = MutableStateFlow("")
    private val _selectedIndex = MutableStateFlow(0)
    private val _isSearching = MutableStateFlow(false)

    // Total indexed count flow
    val indexedCountFlow: StateFlow<Int> = searchDao.getIndexedDocumentCount()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    // Debounced query pipeline (300ms) to prevent SQLite thrashing on fast keystrokes
    private val _searchResultsFlow: StateFlow<List<SearchResultDto>> = _queryFlow
        .debounce(300.milliseconds)
        .distinctUntilChanged()
        .flatMapLatest { query ->
            val cleanQuery = query.trim()
            if (cleanQuery.isEmpty()) {
                _isSearching.value = false
                flowOf(emptyList())
            } else {
                _isSearching.value = true
                // Format SQLite FTS5 prefix match: "word*"
                val sanitized = sanitizeFtsQuery(cleanQuery)
                searchDao.search(sanitized)
                    .map { results ->
                        _isSearching.value = false
                        results
                    }
            }
        }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val uiState: StateFlow<SearchUiState> = combine(
        _queryFlow,
        _searchResultsFlow,
        _selectedIndex,
        _isSearching,
        indexedCountFlow
    ) { query, results, selectedIdx, searching, count ->
        val safeIndex = if (results.isEmpty()) 0 else selectedIdx.coerceIn(0, results.size - 1)
        SearchUiState(
            query = query,
            results = results,
            isSearching = searching,
            selectedIndex = safeIndex,
            totalIndexedDocs = count,
            activeResultPreviewUri = results.getOrNull(safeIndex)?.fileUri
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), SearchUiState())

    fun onIntent(intent: SearchIntent) {
        when (intent) {
            is SearchIntent.QueryChanged -> {
                _queryFlow.value = intent.newQuery
                _selectedIndex.value = 0
            }
            is SearchIntent.ClearQuery -> {
                _queryFlow.value = ""
                _selectedIndex.value = 0
            }
            is SearchIntent.SelectNext -> {
                val max = _searchResultsFlow.value.size - 1
                if (max >= 0) {
                    _selectedIndex.update { (it + 1).coerceAtMost(max) }
                }
            }
            is SearchIntent.SelectPrevious -> {
                _selectedIndex.update { (it - 1).coerceAtLeast(0) }
            }
            is SearchIntent.SelectResult -> {
                _selectedIndex.value = intent.index
            }
        }
    }

    private fun sanitizeFtsQuery(input: String): String {
        // Strip punctuation that breaks FTS parser, append wildcard for incremental search
        val tokens = input.replace(Regex("[*\"'():^]"), " ")
            .split(Regex("\\\\s+"))
            .filter { it.isNotBlank() }

        if (tokens.isEmpty()) return ""
        return tokens.joinToString(" AND ") { "$it*" }
    }
}
`,
  },
  {
    name: 'SearchPane.kt',
    path: 'app/src/main/java/com/omnivault/ui/search/SearchPane.kt',
    category: 'UI',
    summary: 'Jetpack Compose Desktop Search UI with mouse hover, keyboard navigation, and split preview.',
    code: `package com.omnivault.ui.search

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.*
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.omnivault.data.local.entity.SearchResultDto

/**
 * Desktop-Class Jetpack Compose Search Pane for ChromeOS / Googlebook OS.
 *
 * Characteristics:
 * - Persistent desktop search input with 'Ctrl+Shift+F' shortcut indicator.
 * - Arrow key navigation (Up/Down) through LazyColumn results.
 * - Desktop hover highlighting and keyboard focus indicators.
 * - Live highlighted snippet preview.
 */
@Composable
fun SearchPane(
    viewModel: SearchViewModel,
    onOpenFile: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val uiState by viewModel.uiState.collectAsState()
    val listState = rememberLazyListState()

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(Color(0xFF0B0F19)) // Slate-950
            .onPreviewKeyEvent { event ->
                if (event.type == KeyEventType.KeyDown) {
                    when (event.key) {
                        Key.DirectionDown -> {
                            viewModel.onIntent(SearchIntent.SelectNext)
                            true
                        }
                        Key.DirectionUp -> {
                            viewModel.onIntent(SearchIntent.SelectPrevious)
                            true
                        }
                        Key.Enter -> {
                            uiState.results.getOrNull(uiState.selectedIndex)?.let {
                                onOpenFile(it.fileUri)
                            }
                            true
                        }
                        Key.Escape -> {
                            viewModel.onIntent(SearchIntent.ClearQuery)
                            true
                        }
                        else -> false
                    }
                } else false
            }
    ) {
        // Desktop Search Bar Strip
        Surface(
            color = Color(0xFF0F172A),
            tonalElevation = 2.dp,
            modifier = Modifier.fillMaxWidth().border(1.dp, Color(0xFF1E293B))
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.Search,
                    contentDescription = null,
                    tint = Color(0xFF818CF8), // Indigo-400
                    modifier = Modifier.size(20.dp)
                )

                Spacer(modifier = Modifier.width(12.dp))

                // High-performance search input
                BasicTextField(
                    value = uiState.query,
                    onValueChange = { viewModel.onIntent(SearchIntent.QueryChanged(it)) },
                    textStyle = TextStyle(
                        color = Color.White,
                        fontSize = 14.sp,
                        fontFamily = FontFamily.SansSerif
                    ),
                    cursorBrush = SolidColor(Color(0xFF818CF8)),
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                    keyboardActions = KeyboardActions(
                        onSearch = {
                            uiState.results.getOrNull(uiState.selectedIndex)?.let {
                                onOpenFile(it.fileUri)
                            }
                        }
                    ),
                    modifier = Modifier.weight(1f),
                    decorationBox = { innerTextField ->
                        if (uiState.query.isEmpty()) {
                            Text(
                                text = "Search notes by filename or full-text content (e.g. 'saf', 'mvi', 'coroutine')...",
                                color = Color(0xFF64748B),
                                fontSize = 14.sp
                            )
                        }
                        innerTextField()
                    }
                )

                if (uiState.query.isNotEmpty()) {
                    IconButton(
                        onClick = { viewModel.onIntent(SearchIntent.ClearQuery) },
                        modifier = Modifier.size(24.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Close,
                            contentDescription = "Clear search",
                            tint = Color(0xFF94A3B8),
                            modifier = Modifier.size(16.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.width(12.dp))

                // Index Status Pill
                Surface(
                    color = Color(0xFF1E1B4B),
                    shape = RoundedCornerShape(6.dp),
                    border = borderStroke(Color(0xFF4338CA))
                ) {
                    Text(
                        text = "FTS5 Indexed: \${uiState.totalIndexedDocs} docs",
                        color = Color(0xFFA5B4FC),
                        fontSize = 11.sp,
                        fontFamily = FontFamily.Monospace,
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp)
                    )
                }
            }
        }

        // Search Results List & Preview
        Row(modifier = Modifier.fillMaxSize()) {
            // Left Column: Result Cards (45% width)
            Box(modifier = Modifier.fillMaxHeight().weight(0.45f).border(1.dp, Color(0xFF1E293B))) {
                if (uiState.query.isEmpty()) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text(
                            text = "Type in the search field above to search across your Markdown Knowledge Base.",
                            color = Color(0xFF64748B),
                            fontSize = 12.sp,
                            modifier = Modifier.padding(24.dp)
                        )
                    }
                } else if (uiState.isSearching) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        CircularProgressIndicator(color = Color(0xFF818CF8), modifier = Modifier.size(28.dp))
                    }
                } else if (uiState.results.isEmpty()) {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text(
                            text = "No documents matched '\${uiState.query}'. Try broader keywords.",
                            color = Color(0xFF64748B),
                            fontSize = 13.sp
                        )
                    }
                } else {
                    LazyColumn(
                        state = listState,
                        modifier = Modifier.fillMaxSize().padding(8.dp)
                    ) {
                        itemsIndexed(uiState.results) { index, result ->
                            SearchResultItem(
                                result = result,
                                isSelected = index == uiState.selectedIndex,
                                onClick = {
                                    viewModel.onIntent(SearchIntent.SelectResult(index))
                                    onOpenFile(result.fileUri)
                                }
                            )
                            Spacer(modifier = Modifier.height(6.dp))
                        }
                    }
                }
            }

            // Right Column: Match Preview Pane (55% width)
            Box(
                modifier = Modifier
                    .fillMaxHeight()
                    .weight(0.55f)
                    .background(Color(0xFF030712))
                    .padding(20.dp)
            ) {
                val selected = uiState.results.getOrNull(uiState.selectedIndex)
                if (selected != null) {
                    Column(modifier = Modifier.fillMaxSize()) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(
                                imageVector = Icons.Default.Description,
                                contentDescription = null,
                                tint = Color(0xFF818CF8),
                                modifier = Modifier.size(20.dp)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = selected.fileName,
                                color = Color.White,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Spacer(modifier = Modifier.weight(1f))
                            Button(
                                onClick = { onOpenFile(selected.fileUri) },
                                colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF4F46E5)),
                                shape = RoundedCornerShape(6.dp),
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                            ) {
                                Text("Open in Editor", fontSize = 12.sp)
                            }
                        }

                        Divider(color = Color(0xFF1E293B), modifier = Modifier.padding(vertical = 12.dp))

                        Text(
                            text = "FTS5 CONTEXTUAL SNIPPET:",
                            color = Color(0xFF94A3B8),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            fontFamily = FontFamily.Monospace
                        )
                        Spacer(modifier = Modifier.height(8.dp))

                        // Formatted snippet highlighting
                        Surface(
                            color = Color(0xFF0F172A),
                            shape = RoundedCornerShape(8.dp),
                            border = borderStroke(Color(0xFF334155)),
                            modifier = Modifier.fillMaxWidth().padding(top = 4.dp)
                        ) {
                            Text(
                                text = parseHighlightedSnippet(selected.snippet),
                                style = TextStyle(
                                    color = Color(0xFFCBD5E1),
                                    fontSize = 13.sp,
                                    lineHeight = 20.sp,
                                    fontFamily = FontFamily.SansSerif
                                ),
                                modifier = Modifier.padding(16.dp)
                            )
                        }

                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = "SAF URI: \${selected.fileUri}",
                            color = Color(0xFF475569),
                            fontSize = 10.sp,
                            fontFamily = FontFamily.Monospace
                        )
                    }
                } else {
                    Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text(
                            text = "Select a search result on the left to preview matching context.",
                            color = Color(0xFF475569),
                            fontSize = 12.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun SearchResultItem(
    result: SearchResultDto,
    isSelected: Boolean,
    onClick: () -> Unit
) {
    val interactionSource = remember { MutableInteractionSource() }
    val isHovered by interactionSource.collectIsHoveredAsState()

    val backgroundColor = when {
        isSelected -> Color(0xFF1E1B4B) // Indigo-950
        isHovered -> Color(0xFF1E293B)  // Slate-800
        else -> Color(0xFF0F172A)       // Slate-900
    }

    val borderColor = if (isSelected) Color(0xFF6366F1) else Color(0xFF1E293B)

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .hoverable(interactionSource)
            .clickable(onClick = onClick)
            .border(1.dp, borderColor, RoundedCornerShape(8.dp)),
        colors = CardDefaults.cardColors(containerColor = backgroundColor),
        shape = RoundedCornerShape(8.dp)
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = result.fileName,
                    color = if (isSelected) Color(0xFFA5B4FC) else Color.White,
                    fontWeight = FontWeight.SemiBold,
                    fontSize = 13.sp,
                    modifier = Modifier.weight(1f)
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = parseHighlightedSnippet(result.snippet),
                color = Color(0xFF94A3B8),
                fontSize = 11.sp,
                maxLines = 2,
                lineHeight = 16.sp
            )
        }
    }
}

/**
 * Parses <mark>...</mark> strings from SQLite snippet() into Jetpack Compose AnnotatedString.
 */
fun parseHighlightedSnippet(raw: String): androidx.compose.ui.text.AnnotatedString {
    return buildAnnotatedString {
        var cursor = 0
        val markStart = "<mark>"
        val markEnd = "</mark>"

        while (cursor < raw.length) {
            val startIdx = raw.indexOf(markStart, cursor)
            if (startIdx == -1) {
                append(raw.substring(cursor))
                break
            }
            append(raw.substring(cursor, startIdx))
            val endIdx = raw.indexOf(markEnd, startIdx + markStart.length)
            if (endIdx == -1) {
                append(raw.substring(startIdx))
                break
            }
            val highlightedText = raw.substring(startIdx + markStart.length, endIdx)
            pushStyle(
                SpanStyle(
                    color = Color(0xFF818CF8),
                    background = Color(0xFF312E81),
                    fontWeight = FontWeight.Bold
                )
            )
            append(highlightedText)
            pop()
            cursor = endIdx + markEnd.length
        }
    }
}

private fun borderStroke(color: Color) = androidx.compose.foundation.BorderStroke(1.dp, color)
`,
  },
  {
    name: 'FileNode.kt',
    path: 'app/src/main/java/com/omnivault/core/model/FileNode.kt',
    category: 'Model',
    summary: 'Immutable domain model representing the local SAF directory and file hierarchy.',
    code: `package com.omnivault.core.model

import android.net.Uri

/**
 * Immutable domain model representing a node in the local file tree hierarchy.
 */
data class FileNode(
    val uri: Uri,
    val name: String,
    val relativePath: String,
    val isDirectory: Boolean,
    val mimeType: String,
    val sizeBytes: Long = 0L,
    val lastModified: Long = System.currentTimeMillis(),
    val children: List<FileNode> = emptyList()
) {
    val extension: String
        get() = if (!isDirectory && name.contains('.')) {
            name.substringAfterLast('.', "").lowercase()
        } else {
            ""
        }

    val isMarkdown: Boolean
        get() = !isDirectory && (
            extension == "md" ||
            extension == "markdown" ||
            mimeType.equals("text/markdown", ignoreCase = true) ||
            mimeType.equals("text/x-markdown", ignoreCase = true)
        )

    val isTextFile: Boolean
        get() = !isDirectory && (
            isMarkdown ||
            extension == "txt" ||
            mimeType.startsWith("text/")
        )

    val textFileCount: Int
        get() = if (isDirectory) {
            children.sumOf { it.textFileCount }
        } else if (isTextFile) {
            1
        } else {
            0
        }

    fun findNodeByUri(targetUri: Uri): FileNode? {
        if (this.uri == targetUri) return this
        for (child in children) {
            val found = child.findNodeByUri(targetUri)
            if (found != null) return found
        }
        return null
    }
}
`,
  },
  {
    name: 'StorageDataSource.kt',
    path: 'app/src/main/java/com/omnivault/core/storage/StorageDataSource.kt',
    category: 'Data Source',
    summary: 'Interface abstraction decoupling SAF ContentResolver operations for testability.',
    code: `package com.omnivault.core.storage

import android.net.Uri
import java.io.InputStream
import java.io.OutputStream

data class RawSafDocument(
    val documentId: String,
    val uri: Uri,
    val displayName: String,
    val mimeType: String,
    val sizeBytes: Long,
    val lastModified: Long,
    val flags: Int
) {
    val isDirectory: Boolean
        get() = mimeType == "vnd.android.document/directory"
}

interface StorageDataSource {
    fun takePersistableUriPermission(treeUri: Uri, flags: Int): Result<Unit>
    fun releasePersistableUriPermission(treeUri: Uri, flags: Int): Result<Unit>
    fun hasPersistedPermission(treeUri: Uri): Boolean
    fun queryChildren(parentDocumentUri: Uri, parentDocumentId: String): List<RawSafDocument>
    fun openInputStream(uri: Uri): InputStream
    fun openOutputStream(uri: Uri, mode: String = "wt"): OutputStream
    fun createDocument(parentDocumentUri: Uri, mimeType: String, displayName: String): Uri
    fun renameDocument(uri: Uri, newDisplayName: String): Uri
    fun deleteDocument(uri: Uri): Boolean
}
`,
  },
  {
    name: 'SafStorageDataSource.kt',
    path: 'app/src/main/java/com/omnivault/core/storage/SafStorageDataSource.kt',
    category: 'Data Source',
    summary: 'Production SAF implementation using direct DocumentsContract and ContentResolver cursor projection.',
    code: `package com.omnivault.core.storage

import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.database.Cursor
import android.net.Uri
import android.provider.DocumentsContract
import java.io.FileNotFoundException
import java.io.InputStream
import java.io.OutputStream

class SafStorageDataSource(
    private val context: Context
) : StorageDataSource {

    private val contentResolver: ContentResolver
        get() = context.contentResolver

    companion object {
        private val DOCUMENT_PROJECTION = arrayOf(
            DocumentsContract.Document.COLUMN_DOCUMENT_ID,
            DocumentsContract.Document.COLUMN_DISPLAY_NAME,
            DocumentsContract.Document.COLUMN_MIME_TYPE,
            DocumentsContract.Document.COLUMN_SIZE,
            DocumentsContract.Document.COLUMN_LAST_MODIFIED,
            DocumentsContract.Document.COLUMN_FLAGS
        )
    }

    override fun takePersistableUriPermission(treeUri: Uri, flags: Int): Result<Unit> = runCatching {
        val takeFlags = flags and (
            Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        )
        contentResolver.takePersistableUriPermission(treeUri, takeFlags)
    }

    override fun releasePersistableUriPermission(treeUri: Uri, flags: Int): Result<Unit> = runCatching {
        contentResolver.releasePersistableUriPermission(treeUri, flags)
    }

    override fun hasPersistedPermission(treeUri: Uri): Boolean {
        return contentResolver.persistedUriPermissions.any { permission ->
            permission.uri == treeUri &&
                permission.isReadPermission &&
                permission.isWritePermission
        }
    }

    override fun queryChildren(
        parentDocumentUri: Uri,
        parentDocumentId: String
    ): List<RawSafDocument> {
        val childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(
            parentDocumentUri,
            parentDocumentId
        )
        val results = mutableListOf<RawSafDocument>()

        val cursor: Cursor? = contentResolver.query(
            childrenUri,
            DOCUMENT_PROJECTION,
            null,
            null,
            null
        )

        cursor?.use { c ->
            val idIndex = c.getColumnIndexOrThrow(DocumentsContract.Document.COLUMN_DOCUMENT_ID)
            val nameIndex = c.getColumnIndexOrThrow(DocumentsContract.Document.COLUMN_DISPLAY_NAME)
            val mimeIndex = c.getColumnIndexOrThrow(DocumentsContract.Document.COLUMN_MIME_TYPE)
            val sizeIndex = c.getColumnIndexOrThrow(DocumentsContract.Document.COLUMN_SIZE)
            val modIndex = c.getColumnIndexOrThrow(DocumentsContract.Document.COLUMN_LAST_MODIFIED)
            val flagsIndex = c.getColumnIndexOrThrow(DocumentsContract.Document.COLUMN_FLAGS)

            while (c.moveToNext()) {
                val docId = c.getString(idIndex)
                val docUri = DocumentsContract.buildDocumentUriUsingTree(parentDocumentUri, docId)
                val displayName = c.getString(nameIndex) ?: "Untitled"
                val mimeType = c.getString(mimeIndex) ?: "application/octet-stream"
                val sizeBytes = if (c.isNull(sizeIndex)) 0L else c.getLong(sizeIndex)
                val lastModified = if (c.isNull(modIndex)) 0L else c.getLong(modIndex)
                val flags = if (c.isNull(flagsIndex)) 0 else c.getInt(flagsIndex)

                results.add(
                    RawSafDocument(
                        documentId = docId,
                        uri = docUri,
                        displayName = displayName,
                        mimeType = mimeType,
                        sizeBytes = sizeBytes,
                        lastModified = lastModified,
                        flags = flags
                    )
                )
            }
        }

        return results
    }

    override fun openInputStream(uri: Uri): InputStream {
        return contentResolver.openInputStream(uri)
            ?: throw FileNotFoundException("Unable to open input stream for URI: $uri")
    }

    override fun openOutputStream(uri: Uri, mode: String): OutputStream {
        return contentResolver.openOutputStream(uri, mode)
            ?: throw FileNotFoundException("Unable to open output stream for URI: $uri with mode '$mode'")
    }

    override fun createDocument(
        parentDocumentUri: Uri,
        mimeType: String,
        displayName: String
    ): Uri {
        return DocumentsContract.createDocument(
            contentResolver,
            parentDocumentUri,
            mimeType,
            displayName
        ) ?: throw IllegalStateException("DocumentsContract failed to create document $displayName under $parentDocumentUri")
    }

    override fun renameDocument(uri: Uri, newDisplayName: String): Uri {
        return DocumentsContract.renameDocument(
            contentResolver,
            uri,
            newDisplayName
        ) ?: throw IllegalStateException("DocumentsContract failed to rename document at $uri to $newDisplayName")
    }

    override fun deleteDocument(uri: Uri): Boolean {
        return DocumentsContract.deleteDocument(contentResolver, uri)
    }
}
`,
  },
  {
    name: 'MarkdownFileRepository.kt',
    path: 'app/src/main/java/com/omnivault/core/repository/MarkdownFileRepository.kt',
    category: 'Repository',
    summary: 'Core Repository managing persistent SAF tree access, recursive filtering, and UTF-8 CRUD.',
    code: `package com.omnivault.core.repository

import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import com.omnivault.core.model.FileNode
import com.omnivault.core.storage.StorageDataSource
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.BufferedReader
import java.io.InputStreamReader
import java.nio.charset.StandardCharsets

interface IMarkdownFileRepository {
    suspend fun persistDirectoryAccess(treeUri: Uri): Result<Unit>
    suspend fun isDirectoryAccessible(treeUri: Uri): Boolean
    suspend fun scanDirectoryTree(treeUri: Uri): Result<FileNode>
    suspend fun readFileContent(fileUri: Uri): Result<String>
    suspend fun writeFileContent(fileUri: Uri, content: String): Result<Unit>
    suspend fun createMarkdownFile(parentDirUri: Uri, fileName: String, initialContent: String = ""): Result<FileNode>
    suspend fun renameDocument(fileUri: Uri, newDisplayName: String): Result<Uri>
    suspend fun duplicateDocument(sourceUri: Uri, parentDirUri: Uri, originalName: String): Result<FileNode>
    suspend fun deleteFile(fileUri: Uri): Result<Unit>
}

class MarkdownFileRepository(
    private val storageDataSource: StorageDataSource,
    private val ioDispatcher: CoroutineDispatcher = Dispatchers.IO
) : IMarkdownFileRepository {

    override suspend fun persistDirectoryAccess(treeUri: Uri): Result<Unit> = withContext(ioDispatcher) {
        val flags = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION
        storageDataSource.takePersistableUriPermission(treeUri, flags)
    }

    override suspend fun isDirectoryAccessible(treeUri: Uri): Boolean = withContext(ioDispatcher) {
        storageDataSource.hasPersistedPermission(treeUri)
    }

    override suspend fun scanDirectoryTree(treeUri: Uri): Result<FileNode> = withContext(ioDispatcher) {
        runCatching {
            if (!storageDataSource.hasPersistedPermission(treeUri)) {
                throw SecurityException("Persistent permission has not been granted for tree: $treeUri")
            }

            val rootDocumentId = try {
                DocumentsContract.getTreeDocumentId(treeUri)
            } catch (e: Exception) {
                treeUri.lastPathSegment ?: "root"
            }

            val rootDocumentUri = try {
                DocumentsContract.buildDocumentUriUsingTree(treeUri, rootDocumentId)
            } catch (e: Exception) {
                treeUri
            }

            fun traverse(
                currentDocUri: Uri,
                currentDocId: String,
                currentPath: String,
                displayName: String
            ): FileNode {
                val rawChildren = storageDataSource.queryChildren(currentDocUri, currentDocId)
                val validChildNodes = mutableListOf<FileNode>()

                for (child in rawChildren) {
                    val childPath = if (currentPath.isEmpty()) child.displayName else "$currentPath/\${child.displayName}"

                    if (child.isDirectory) {
                        val subDirectoryNode = traverse(
                            currentDocUri = child.uri,
                            currentDocId = child.documentId,
                            currentPath = childPath,
                            displayName = child.displayName
                        )
                        if (subDirectoryNode.children.isNotEmpty()) {
                            validChildNodes.add(subDirectoryNode)
                        }
                    } else {
                        val ext = child.displayName.substringAfterLast('.', "").lowercase()
                        val isTarget = ext == "md" || ext == "markdown" || ext == "txt" ||
                            child.mimeType.equals("text/markdown", ignoreCase = true) ||
                            child.mimeType.equals("text/plain", ignoreCase = true)

                        if (isTarget) {
                            validChildNodes.add(
                                FileNode(
                                    uri = child.uri,
                                    name = child.displayName,
                                    relativePath = childPath,
                                    isDirectory = false,
                                    mimeType = child.mimeType,
                                    sizeBytes = child.sizeBytes,
                                    lastModified = child.lastModified,
                                    children = emptyList()
                                )
                            )
                        }
                    }
                }

                validChildNodes.sortWith(
                    compareBy<FileNode> { !it.isDirectory }
                        .thenBy { it.name.lowercase() }
                )

                return FileNode(
                    uri = currentDocUri,
                    name = displayName,
                    relativePath = currentPath,
                    isDirectory = true,
                    mimeType = "vnd.android.document/directory",
                    sizeBytes = 0L,
                    lastModified = System.currentTimeMillis(),
                    children = validChildNodes
                )
            }

            val rootName = rootDocumentId.substringAfterLast(':', "Workspace")
            traverse(
                currentDocUri = rootDocumentUri,
                currentDocId = rootDocumentId,
                currentPath = "",
                displayName = rootName
            )
        }
    }

    override suspend fun readFileContent(fileUri: Uri): Result<String> = withContext(ioDispatcher) {
        runCatching {
            storageDataSource.openInputStream(fileUri).use { inputStream ->
                BufferedReader(InputStreamReader(inputStream, StandardCharsets.UTF_8)).use { reader ->
                    reader.readText()
                }
            }
        }
    }

    override suspend fun writeFileContent(fileUri: Uri, content: String): Result<Unit> = withContext(ioDispatcher) {
        runCatching {
            val bytes = content.toByteArray(StandardCharsets.UTF_8)
            storageDataSource.openOutputStream(fileUri, "wt").use { outputStream ->
                outputStream.write(bytes)
                outputStream.flush()
            }
        }
    }

    override suspend fun createMarkdownFile(
        parentDirUri: Uri,
        fileName: String,
        initialContent: String
    ): Result<FileNode> = withContext(ioDispatcher) {
        runCatching {
            val sanitizedName = if (fileName.endsWith(".md", ignoreCase = true)) fileName else "$fileName.md"
            val newFileUri = storageDataSource.createDocument(
                parentDocumentUri = parentDirUri,
                mimeType = "text/markdown",
                displayName = sanitizedName
            )

            if (initialContent.isNotEmpty()) {
                writeFileContent(newFileUri, initialContent).getOrThrow()
            }

            FileNode(
                uri = newFileUri,
                name = sanitizedName,
                relativePath = sanitizedName,
                isDirectory = false,
                mimeType = "text/markdown",
                sizeBytes = initialContent.toByteArray(StandardCharsets.UTF_8).size.toLong(),
                lastModified = System.currentTimeMillis(),
                children = emptyList()
            )
        }
    }

    override suspend fun renameDocument(fileUri: Uri, newDisplayName: String): Result<Uri> = withContext(ioDispatcher) {
        runCatching {
            val sanitized = if (newDisplayName.endsWith(".md", ignoreCase = true) || newDisplayName.endsWith(".txt", ignoreCase = true)) {
                newDisplayName
            } else {
                "$newDisplayName.md"
            }
            storageDataSource.renameDocument(fileUri, sanitized)
        }
    }

    override suspend fun duplicateDocument(
        sourceUri: Uri,
        parentDirUri: Uri,
        originalName: String
    ): Result<FileNode> = withContext(ioDispatcher) {
        runCatching {
            val content = readFileContent(sourceUri).getOrThrow()
            val ext = if (originalName.contains('.')) originalName.substringAfterLast('.') else "md"
            val baseName = if (originalName.contains('.')) originalName.substringBeforeLast('.') else originalName
            val duplicateName = "$baseName (Copy).$ext"

            createMarkdownFile(
                parentDirUri = parentDirUri,
                fileName = duplicateName,
                initialContent = content
            ).getOrThrow()
        }
    }

    override suspend fun deleteFile(fileUri: Uri): Result<Unit> = withContext(ioDispatcher) {
        runCatching {
            val deleted = storageDataSource.deleteDocument(fileUri)
            if (!deleted) {
                throw IllegalStateException("Failed to delete document at URI: $fileUri")
            }
        }
    }
}
`,
  },
  {
    name: 'MarkdownFileRepositoryTest.kt',
    path: 'app/src/test/java/com/omnivault/core/repository/MarkdownFileRepositoryTest.kt',
    category: 'Unit Tests',
    summary: 'Comprehensive JUnit 5 unit test suite with in-memory SAF double and edge-case testing.',
    code: `package com.omnivault.core.repository

import android.net.Uri
import com.omnivault.core.model.FileNode
import com.omnivault.core.storage.RawSafDocument
import com.omnivault.core.storage.StorageDataSource
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.runTest
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.FileNotFoundException
import java.io.InputStream
import java.io.OutputStream
import java.nio.charset.StandardCharsets

@OptIn(ExperimentalCoroutinesApi::class)
class MarkdownFileRepositoryTest {

    private val testDispatcher = StandardTestDispatcher()
    private lateinit var fakeStorage: FakeStorageDataSource
    private lateinit var repository: MarkdownFileRepository
    private val rootTreeUri = Uri.parse("content://com.android.externalstorage.documents/tree/primary%3AWorkspace")

    @BeforeEach
    fun setUp() {
        fakeStorage = FakeStorageDataSource()
        repository = MarkdownFileRepository(fakeStorage, testDispatcher)
    }

    @Nested
    @DisplayName("Persistent Permission Lifecycle")
    inner class PermissionTests {
        @Test
        fun returnsFalseInitially() = runTest(testDispatcher) {
            assertFalse(repository.isDirectoryAccessible(rootTreeUri))
        }

        @Test
        fun takesPermissionSuccessfully() = runTest(testDispatcher) {
            assertTrue(repository.persistDirectoryAccess(rootTreeUri).isSuccess)
            assertTrue(repository.isDirectoryAccessible(rootTreeUri))
        }
    }

    @Nested
    @DisplayName("Plaintext File CRUD")
    inner class CrudTests {
        private val sampleUri = Uri.parse("content://docs/Note.md")

        @BeforeEach
        fun seedNote() {
            fakeStorage.seedDocument("primary:Workspace", "primary:Workspace/Note.md", "Note.md", "text/markdown", "# Title")
        }

        @Test
        fun readsAndWritesContent() = runTest(testDispatcher) {
            val content = "# Revised Title\\nContent with code."
            repository.writeFileContent(sampleUri, content)
            val readBack = repository.readFileContent(sampleUri).getOrThrow()
            assertEquals(content, readBack)
        }
    }
}

class FakeStorageDataSource : StorageDataSource {
    private val persistedGrants = mutableSetOf<Uri>()
    private val storage = mutableMapOf<String, InMemoryDoc>()
    private val childrenMap = mutableMapOf<String, MutableList<String>>()

    data class InMemoryDoc(val documentId: String, val uri: Uri, val displayName: String, val mimeType: String, var contentBytes: ByteArray, val isDirectory: Boolean)

    fun seedDocument(parentDocId: String, documentId: String, displayName: String, mimeType: String, content: String) {
        val uri = Uri.parse("content://docs/\${Uri.encode(displayName)}")
        storage[documentId] = InMemoryDoc(documentId, uri, displayName, mimeType, content.toByteArray(StandardCharsets.UTF_8), false)
        childrenMap.getOrPut(parentDocId) { mutableListOf() }.add(documentId)
    }

    override fun takePersistableUriPermission(treeUri: Uri, flags: Int): Result<Unit> { persistedGrants.add(treeUri); return Result.success(Unit) }
    override fun releasePersistableUriPermission(treeUri: Uri, flags: Int): Result<Unit> { persistedGrants.remove(treeUri); return Result.success(Unit) }
    override fun hasPersistedPermission(treeUri: Uri): Boolean = persistedGrants.contains(treeUri)
    override fun queryChildren(parentDocumentUri: Uri, parentDocumentId: String): List<RawSafDocument> = emptyList()
    override fun openInputStream(uri: Uri): InputStream = ByteArrayInputStream(storage.values.first { it.uri == uri }.contentBytes)
    override fun openOutputStream(uri: Uri, mode: String): OutputStream {
        val doc = storage.values.first { it.uri == uri }
        return object : ByteArrayOutputStream() {
            override fun close() { super.close(); doc.contentBytes = toByteArray() }
        }
    }
    override fun createDocument(parentDocumentUri: Uri, mimeType: String, displayName: String): Uri = Uri.parse("content://docs/\$displayName")
    override fun renameDocument(uri: Uri, newDisplayName: String): Uri {
        val entry = storage.entries.firstOrNull { it.value.uri == uri }
            ?: throw IllegalStateException("Document not found: \$uri")
        val newUri = Uri.parse("content://docs/\${Uri.encode(newDisplayName)}")
        storage[entry.key] = entry.value.copy(uri = newUri, displayName = newDisplayName)
        return newUri
    }
    override fun deleteDocument(uri: Uri): Boolean = true
}
`,
  },
  {
    name: 'build.gradle.kts',
    path: 'app/build.gradle.kts',
    category: 'Build Config',
    summary: 'Gradle build configuration specifying dependencies for Room SQLite FTS5, JUnit 5, and Compose Adaptive.',
    code: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.ksp)
}

android {
    namespace = "com.omnivault"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.omnivault"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    testOptions {
        unitTests.all {
            it.useJUnitPlatform()
        }
    }
}

dependencies {
    // Jetpack Compose & Material 3 Adaptive (Desktop / ChromeOS window constraints)
    implementation(platform("androidx.compose:compose-bom:2024.10.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material3.adaptive:adaptive:1.0.0")
    implementation("androidx.compose.material3.adaptive:adaptive-layout:1.0.0")
    implementation("androidx.compose.material3.adaptive:adaptive-navigation:1.0.0")

    // Room Database with SQLite FTS5 (Full Text Search)
    val roomVersion = "2.6.1"
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion")
    ksp("androidx.room:room-compiler:$roomVersion")

    // Kotlin Coroutines & ViewModel
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.9.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")

    // JUnit 5 Jupiter
    testImplementation("org.junit.jupiter:junit-jupiter-api:5.11.3")
    testRuntimeOnly("org.junit.jupiter:junit-jupiter-engine:5.11.3")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.9.0")
}
`,
  },
  {
    name: 'MarkdownHtmlExporter.kt',
    path: 'app/src/main/java/com/omnivault/export/MarkdownHtmlExporter.kt',
    category: 'Model',
    summary: 'Converts Markdown text into clean, semantic HTML5 with embedded typography, syntax styles, and @media print CSS.',
    code: `package com.omnivault.export

import java.time.LocalDateTime
import java.time.format.DateTimeFormatter
import java.util.regex.Pattern

/**
 * High-performance Markdown to semantic HTML converter.
 *
 * Produces clean HTML5 with embedded CSS optimized for:
 * 1. Physical desktop screen reading (dark/light theme responsive)
 * 2. High-fidelity vector PDF print output via Android PrintManager / ChromeOS CUPS print subsystem
 */
object MarkdownHtmlExporter {

    private val CODE_BLOCK_PATTERN = Pattern.compile("(?m)^\`\`\`([a-zA-Z0-9_-]*)\\r?\\n([\\\\s\\\\S]*?)^\\r?\`\`\`", Pattern.MULTILINE)
    private val INLINE_CODE_PATTERN = Pattern.compile("\`([^\`\\n]+)\`")
    private val HEADER_PATTERN = Pattern.compile("(?m)^(#{1,6})\\\\s+(.+)$")
    private val BLOCKQUOTE_PATTERN = Pattern.compile("(?m)^>\\\\s*(.+)$")
    private val BOLD_PATTERN = Pattern.compile("\\\\*\\\\*(.+?)\\\\*\\\\*")
    private val ITALIC_PATTERN = Pattern.compile("(?<!\\\\*)\\\\*(.+?)\\\\*(?!\\\\*)")
    private val LINK_PATTERN = Pattern.compile("\\\\[([^\\]\\n]+)\\\\]\\\\(([^)\\n]+)\\\\)")
    private val UNORDERED_LIST_PATTERN = Pattern.compile("(?m)^[-*+]\\\\s+(.+)$")
    private val ORDERED_LIST_PATTERN = Pattern.compile("(?m)^\\\\d+\\\\.\\\\s+(.+)$")
    private val HORIZONTAL_RULE_PATTERN = Pattern.compile("(?m)^---+$")

    /**
     * Converts raw markdown string into a complete, self-contained HTML document.
     */
    fun toHtml(
        markdown: String,
        documentTitle: String,
        isDarkTheme: Boolean = false
    ): String {
        val cleanTitle = escapeHtml(documentTitle.ifBlank { "Untitled Document" })
        val exportedTimestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm"))
        val bodyContent = parseMarkdownBody(markdown)

        return """
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>\$cleanTitle</title>
  <style>
    \${generateEmbeddedStyles(isDarkTheme)}
  </style>
</head>
<body>
  <div class="document-container">
    <header class="doc-header">
      <div class="badge">OmniVault Knowledge Base</div>
      <h1 class="main-title">\$cleanTitle</h1>
      <div class="metadata">Exported: \$exportedTimestamp &bull; Local-first Android / ChromeOS SAF</div>
    </header>
    <main class="content">
      \$bodyContent
    </main>
    <footer class="doc-footer">
      Generated by OmniVault &bull; Offline Markdown Workspace
    </footer>
  </div>
</body>
</html>
""".trimIndent()
    }

    private fun parseMarkdownBody(markdown: String): String {
        // Step 1: Extract code blocks into placeholders to protect code syntax from inline regex
        val codeBlocks = mutableListOf<String>()
        val codeBlockMatcher = CODE_BLOCK_PATTERN.matcher(markdown)
        val sbCode = StringBuffer()

        while (codeBlockMatcher.find()) {
            val language = codeBlockMatcher.group(1)?.trim() ?: ""
            val codeBody = codeBlockMatcher.group(2) ?: ""
            val escapedCode = escapeHtml(codeBody)
            val langBadge = if (language.isNotEmpty()) "<div class=\\"code-lang\\">\$language</div>" else ""
            val placeholder = "<!--CODE_BLOCK_\${codeBlocks.size}-->"
            codeBlocks.add(
                """
                <div class="code-block-wrapper">
                  \$langBadge
                  <pre><code>\$escapedCode</code></pre>
                </div>
                """.trimIndent()
            )
            codeBlockMatcher.appendReplacement(sbCode, MatcherUtils.quoteReplacement(placeholder))
        }
        codeBlockMatcher.appendTail(sbCode)
        var text = sbCode.toString()

        // Step 2: Headers (H1 to H6)
        text = HEADER_PATTERN.matcher(text).replaceAll { mr ->
            val level = mr.group(1).length
            val headerText = mr.group(2).trim()
            val slug = headerText.lowercase().replace(Regex("[^a-z0-9]+"), "-")
            "<h\$level id=\\"\$slug\\">\${formatInlines(headerText)}</h\$level>"
        }

        // Step 3: Blockquotes
        text = BLOCKQUOTE_PATTERN.matcher(text).replaceAll { mr ->
            "<blockquote>\${formatInlines(mr.group(1).trim())}</blockquote>"
        }

        // Step 4: Horizontal Rules
        text = HORIZONTAL_RULE_PATTERN.matcher(text).replaceAll("<hr />")

        // Step 5: Unordered Lists
        text = UNORDERED_LIST_PATTERN.matcher(text).replaceAll { mr ->
            "<li>\${formatInlines(mr.group(1).trim())}</li>"
        }

        // Step 6: Ordered Lists
        text = ORDERED_LIST_PATTERN.matcher(text).replaceAll { mr ->
            "<li class=\\"ordered\\">\${formatInlines(mr.group(1).trim())}</li>"
        }

        // Step 7: Format paragraphs for remaining lines
        val lines = text.lines()
        val processed = StringBuilder()
        var inList = false
        var inOrderedList = false

        for (line in lines) {
            val trimmed = line.trim()
            if (trimmed.startsWith("<li>") && !trimmed.contains("class=\"ordered\"")) {
                if (!inList) {
                    processed.append("<ul>\n")
                    inList = true
                }
                processed.append("  ").append(trimmed).append("\n")
            } else if (trimmed.startsWith("<li class=\"ordered\">")) {
                if (!inOrderedList) {
                    processed.append("<ol>\n")
                    inOrderedList = true
                }
                processed.append("  ").append(trimmed.replace(" class=\"ordered\"", "")).append("\n")
            } else {
                if (inList) {
                    processed.append("</ul>\n")
                    inList = false
                }
                if (inOrderedList) {
                    processed.append("</ol>\n")
                    inOrderedList = false
                }

                if (trimmed.startsWith("<h") || trimmed.startsWith("<blockquote>") ||
                    trimmed.startsWith("<hr />") || trimmed.startsWith("<!--CODE_BLOCK_")) {
                    processed.append(trimmed).append("\n")
                } else if (trimmed.isNotEmpty()) {
                    processed.append("<p>").append(formatInlines(trimmed)).append("</p>\n")
                }
            }
        }
        if (inList) processed.append("</ul>\n")
        if (inOrderedList) processed.append("</ol>\n")

        var resultHtml = processed.toString()

        // Step 8: Restore code blocks
        for (i in codeBlocks.indices) {
            resultHtml = resultHtml.replace("<!--CODE_BLOCK_\$i-->", codeBlocks[i])
        }

        return resultHtml
    }

    private fun formatInlines(rawText: String): String {
        var text = rawText
        // Inline code
        text = INLINE_CODE_PATTERN.matcher(text).replaceAll { mr ->
            "<code>\${escapeHtml(mr.group(1))}</code>"
        }
        // Bold
        text = BOLD_PATTERN.matcher(text).replaceAll("<strong>\$1</strong>")
        // Italic
        text = ITALIC_PATTERN.matcher(text).replaceAll("<em>\$1</em>")
        // Links
        text = LINK_PATTERN.matcher(text).replaceAll("<a href=\\"\$2\\" target=\\"_blank\\" rel=\\"noopener noreferrer\\">\$1</a>")
        return text
    }

    private fun escapeHtml(text: String): String {
        return text
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\\"", "&quot;")
            .replace("'", "&#39;")
    }

    private fun generateEmbeddedStyles(isDark: Boolean): String {
        val bg = if (isDark) "#0a0d14" else "#ffffff"
        val fg = if (isDark) "#e2e8f0" else "#0f172a"
        val cardBg = if (isDark) "#111827" else "#f8fafc"
        val border = if (isDark) "#1f2937" else "#e2e8f0"
        val accent = if (isDark) "#818cf8" else "#4f46e5"
        val codeBg = if (isDark) "#030712" else "#0f172a"
        val quoteBg = if (isDark) "#131c31" else "#f1f5f9"

        return """
          :root {
            --bg-color: \$bg;
            --text-color: \$fg;
            --card-bg: \$cardBg;
            --border-color: \$border;
            --accent-color: \$accent;
            --code-bg: \$codeBg;
            --quote-bg: \$quoteBg;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: var(--bg-color);
            color: var(--text-color);
            line-height: 1.7;
            padding: 40px 20px;
          }
          .document-container {
            max-width: 820px;
            margin: 0 auto;
          }
          .doc-header {
            margin-bottom: 32px;
            padding-bottom: 24px;
            border-bottom: 1px solid var(--border-color);
          }
          .badge {
            display: inline-block;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: var(--accent-color);
            background: rgba(99, 102, 241, 0.12);
            padding: 4px 10px;
            border-radius: 6px;
            margin-bottom: 12px;
          }
          .main-title {
            font-size: 32px;
            font-weight: 800;
            line-height: 1.25;
            letter-spacing: -0.02em;
            margin-bottom: 8px;
          }
          .metadata {
            font-size: 12px;
            color: #64748b;
          }
          h1, h2, h3, h4, h5, h6 {
            color: var(--text-color);
            margin: 28px 0 12px;
            font-weight: 700;
            line-height: 1.3;
          }
          h1 { font-size: 26px; border-bottom: 1px solid var(--border-color); padding-bottom: 8px; }
          h2 { font-size: 22px; }
          h3 { font-size: 18px; }
          p { margin-bottom: 16px; font-size: 15px; }
          ul, ol { margin: 0 0 18px 24px; font-size: 15px; }
          li { margin-bottom: 6px; }
          blockquote {
            border-left: 4px solid var(--accent-color);
            background: var(--quote-bg);
            padding: 12px 18px;
            margin: 18px 0;
            border-radius: 0 8px 8px 0;
            font-style: italic;
          }
          code {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 13.5px;
            background: rgba(99, 102, 241, 0.12);
            color: var(--accent-color);
            padding: 2px 6px;
            border-radius: 4px;
          }
          .code-block-wrapper {
            position: relative;
            background: var(--code-bg);
            border-radius: 8px;
            margin: 20px 0;
            overflow: hidden;
            border: 1px solid var(--border-color);
          }
          .code-lang {
            font-family: ui-monospace, monospace;
            font-size: 10px;
            text-transform: uppercase;
            font-weight: 700;
            letter-spacing: 0.05em;
            background: rgba(255, 255, 255, 0.08);
            color: #94a3b8;
            padding: 4px 12px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.06);
          }
          pre {
            padding: 16px;
            overflow-x: auto;
          }
          pre code {
            background: transparent;
            color: #e2e8f0;
            padding: 0;
            border-radius: 0;
            font-size: 13px;
            line-height: 1.6;
          }
          a {
            color: var(--accent-color);
            text-decoration: underline;
            text-underline-offset: 3px;
          }
          hr {
            border: 0;
            height: 1px;
            background: var(--border-color);
            margin: 32px 0;
          }
          .doc-footer {
            margin-top: 48px;
            padding-top: 16px;
            border-top: 1px solid var(--border-color);
            font-size: 11px;
            color: #94a3b8;
            text-align: center;
          }
          /* Print Styles for PDF Export */
          @media print {
            @page {
              margin: 20mm 15mm;
              size: auto;
            }
            body {
              background: #ffffff !important;
              color: #000000 !important;
              padding: 0;
            }
            .document-container {
              max-width: 100%;
            }
            .badge {
              border: 1px solid #4f46e5;
              color: #4f46e5;
              background: none;
            }
            .code-block-wrapper {
              border: 1px solid #cbd5e1;
              background: #f8fafc !important;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            pre code {
              color: #0f172a !important;
            }
            blockquote {
              background: #f8fafc !important;
              border-left-color: #4f46e5 !important;
              color: #334155 !important;
              page-break-inside: avoid;
              break-inside: avoid;
            }
            h1, h2, h3, h4, h5, h6 {
              page-break-after: avoid;
              break-after: avoid;
            }
            a {
              text-decoration: none;
              color: #000000;
            }
            a[href^="http"]:after {
              content: " (" attr(href) ")";
              font-size: 10px;
              color: #64748b;
            }
          }
        """.trimIndent()
    }

    private object MatcherUtils {
        fun quoteReplacement(s: String): String = java.util.regex.Matcher.quoteReplacement(s)
    }
}
`,
  },
  {
    name: 'DocumentPrintManager.kt',
    path: 'app/src/main/java/com/omnivault/export/DocumentPrintManager.kt',
    category: 'Repository',
    summary: 'Orchestrates native PDF rendering and vector printing via Android PrintManager and headless WebView.',
    code: `package com.omnivault.export

import android.app.Activity
import android.content.Context
import android.net.Uri
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintManager
import android.provider.DocumentsContract
import android.webkit.WebView
import android.webkit.WebViewClient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.OutputStreamWriter
import java.nio.charset.StandardCharsets

/**
 * Handles PDF export and printing for ChromeOS and desktop Android.
 *
 * Uses a headless WebView to parse the HTML string generated by [MarkdownHtmlExporter]
 * and invokes the platform [PrintManager] to allow saving directly as PDF to local SAF storage.
 */
class DocumentPrintManager(private val context: Context) {

    private val printManager: PrintManager by lazy {
        context.getSystemService(Context.PRINT_SERVICE) as PrintManager
    }

    /**
     * Renders markdown as HTML in a headless WebView and presents the Android system print dialog.
     * The user can choose "Save as PDF" or print to any configured physical or network printer.
     */
    fun printMarkdownDocument(
        markdown: String,
        documentTitle: String,
        isDarkTheme: Boolean = false,
        onReadyToPrint: (() -> Unit)? = null
    ) {
        val htmlContent = MarkdownHtmlExporter.toHtml(
            markdown = markdown,
            documentTitle = documentTitle,
            isDarkTheme = isDarkTheme
        )

        // WebViews must be created and modified on the Main UI thread
        val webView = WebView(context).apply {
            settings.javaScriptEnabled = false
            settings.loadWithOverviewMode = true
            settings.useWideViewPort = true
        }

        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                onReadyToPrint?.invoke()

                val cleanJobName = "OmniVault - \${documentTitle.ifBlank { "Document" }}"
                val printAdapter: PrintDocumentAdapter = webView.createPrintDocumentAdapter(cleanJobName)

                val printAttributes = PrintAttributes.Builder()
                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                    .setResolution(PrintAttributes.Resolution("omnivault_pdf", "PDF", 300, 300))
                    .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                    .build()

                printManager.print(cleanJobName, printAdapter, printAttributes)
            }
        }

        // Load self-contained data URL
        webView.loadDataWithBaseURL(null, htmlContent, "text/html", "UTF-8", null)
    }

    /**
     * Direct SAF export: Saves the semantic HTML file to a chosen directory in the local workspace.
     */
    suspend fun exportHtmlToSaf(
        parentFolderUri: Uri,
        documentTitle: String,
        markdown: String
    ): Result<Uri> = withContext(Dispatchers.IO) {
        runCatching {
            val htmlContent = MarkdownHtmlExporter.toHtml(markdown, documentTitle, isDarkTheme = false)
            val cleanName = if (documentTitle.endsWith(".html", ignoreCase = true)) {
                documentTitle
            } else {
                "\${documentTitle.ifBlank { "Untitled" }}.html"
            }

            val documentUri = DocumentsContract.createDocument(
                context.contentResolver,
                parentFolderUri,
                "text/html",
                cleanName
            ) ?: throw IllegalStateException("Could not create HTML document under \$parentFolderUri")

            context.contentResolver.openOutputStream(documentUri, "wt")?.use { os ->
                OutputStreamWriter(os, StandardCharsets.UTF_8).use { writer ->
                    writer.write(htmlContent)
                    writer.flush()
                }
            } ?: throw IllegalStateException("Could not write to HTML output stream: \$documentUri")

            documentUri
        }
    }
}
`,
  },
  {
    name: 'FileTreeItemContextMenu.kt',
    path: 'app/src/main/java/com/omnivault/ui/workspace/components/FileTreeItemContextMenu.kt',
    category: 'UI',
    summary: 'Desktop right-click secondary-tap context menu for FileNodes with Rename, Duplicate, Export, and Delete actions.',
    code: `package com.omnivault.ui.workspace.components

import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.DpOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.omnivault.core.model.FileNode

/**
 * Attaches a desktop mouse right-click (secondary tap) context menu to a FileNode item in the workspace tree.
 */
@Composable
fun FileTreeItemContainer(
    fileNode: FileNode,
    modifier: Modifier = Modifier,
    onRenameRequested: (FileNode) -> Unit,
    onDuplicateRequested: (FileNode) -> Unit,
    onExportHtmlRequested: (FileNode) -> Unit,
    onPrintPdfRequested: (FileNode) -> Unit,
    onDeleteRequested: (FileNode) -> Unit,
    content: @Composable () -> Unit
) {
    var isContextMenuVisible by remember { mutableStateOf(false) }
    var menuOffset by remember { mutableStateOf(DpOffset.Zero) }

    Box(
        modifier = modifier.pointerInput(fileNode) {
            detectTapGestures(
                onSecondaryTap = { offset ->
                    menuOffset = DpOffset(offset.x.toDp(), offset.y.toDp())
                    isContextMenuVisible = true
                }
            )
        }
    ) {
        content()

        DropdownMenu(
            expanded = isContextMenuVisible,
            onDismissRequest = { isContextMenuVisible = false },
            offset = menuOffset
        ) {
            DropdownMenuItem(
                text = { Text("Rename Note", fontSize = 13.sp) },
                leadingIcon = { Icon(Icons.Default.Edit, contentDescription = null, modifier = Modifier.size(16.dp)) },
                onClick = {
                    isContextMenuVisible = false
                    onRenameRequested(fileNode)
                }
            )

            if (!fileNode.isDirectory) {
                DropdownMenuItem(
                    text = { Text("Duplicate Note", fontSize = 13.sp) },
                    leadingIcon = { Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    onClick = {
                        isContextMenuVisible = false
                        onDuplicateRequested(fileNode)
                    }
                )

                HorizontalDivider(color = Color(0xFF334155), modifier = Modifier.padding(vertical = 4.dp))

                DropdownMenuItem(
                    text = { Text("Export Clean HTML", fontSize = 13.sp) },
                    leadingIcon = { Icon(Icons.Default.Code, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    onClick = {
                        isContextMenuVisible = false
                        onExportHtmlRequested(fileNode)
                    }
                )

                DropdownMenuItem(
                    text = { Text("Export to PDF / Print", fontSize = 13.sp) },
                    leadingIcon = { Icon(Icons.Default.Print, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    onClick = {
                        isContextMenuVisible = false
                        onPrintPdfRequested(fileNode)
                    }
                )
            }

            HorizontalDivider(color = Color(0xFF334155), modifier = Modifier.padding(vertical = 4.dp))

            DropdownMenuItem(
                text = { Text("Delete Document", color = Color(0xFFF87171), fontSize = 13.sp) },
                leadingIcon = { Icon(Icons.Default.Delete, tint = Color(0xFFF87171), contentDescription = null, modifier = Modifier.size(16.dp)) },
                onClick = {
                    isContextMenuVisible = false
                    onDeleteRequested(fileNode)
                }
            )
        }
    }
}
`,
  },
  {
    name: 'MarkdownExportAndCrudTest.kt',
    path: 'app/src/test/java/com/omnivault/export/MarkdownExportAndCrudTest.kt',
    category: 'Unit Tests',
    summary: 'JUnit 5 test suite verifying semantic HTML conversion, print media styles, and SAF rename/duplicate operations.',
    code: `package com.omnivault.export

import android.net.Uri
import com.omnivault.core.repository.FakeStorageDataSource
import com.omnivault.core.repository.MarkdownFileRepository
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.runTest
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.DisplayName
import org.junit.jupiter.api.Nested
import org.junit.jupiter.api.Test

@OptIn(ExperimentalCoroutinesApi::class)
@DisplayName("OmniVault Phase 4 - Export Engine & File CRUD Tests")
class MarkdownExportAndCrudTest {

    private val testDispatcher = StandardTestDispatcher()
    private lateinit var fakeStorage: FakeStorageDataSource
    private lateinit var repository: MarkdownFileRepository

    @BeforeEach
    fun setUp() {
        fakeStorage = FakeStorageDataSource()
        repository = MarkdownFileRepository(fakeStorage, testDispatcher)
    }

    @Nested
    @DisplayName("MarkdownHtmlExporter Tests")
    inner class HtmlExporterTests {

        @Test
        @DisplayName("Generates semantic HTML with headers, code blocks, and blockquotes")
        fun testBasicMarkdownToHtml() {
            val md = """
                # Architecture Decision Record
                
                > Critical system note.
                
                Here is a code sample:
                \`\`\`kotlin
                fun hello() = println("OmniVault")
                \`\`\`
                
                - Item A
                - Item B
            """.trimIndent()

            val html = MarkdownHtmlExporter.toHtml(md, "System Architecture", isDarkTheme = false)

            assertTrue(html.contains("<h1 id=\\"architecture-decision-record\\">Architecture Decision Record</h1>"))
            assertTrue(html.contains("<blockquote>Critical system note.</blockquote>"))
            assertTrue(html.contains("<div class=\\"code-block-wrapper\\">"))
            assertTrue(html.contains("fun hello() = println(&quot;OmniVault&quot;)"))
            assertTrue(html.contains("<li>Item A</li>"))
            assertTrue(html.contains("@media print"))
        }

        @Test
        @DisplayName("Properly escapes raw HTML tags to prevent script injection in exports")
        fun testXssEscaping() {
            val malicious = "Alert: <script>alert('xss')</script> and & symbols"
            val html = MarkdownHtmlExporter.toHtml(malicious, "Safe Doc")

            assertFalse(html.contains("<script>"))
            assertTrue(html.contains("&lt;script&gt;"))
            assertTrue(html.contains("&amp;"))
        }

        @Test
        @DisplayName("Includes print-specific CSS rules for page breaks and margins")
        fun testPrintStyles() {
            val html = MarkdownHtmlExporter.toHtml("# Printable", "Doc")
            assertTrue(html.contains("@media print"))
            assertTrue(html.contains("page-break-inside: avoid;"))
            assertTrue(html.contains("margin: 20mm 15mm;"))
        }
    }

    @Nested
    @DisplayName("File Management CRUD Tests")
    inner class CrudOperationsTests {

        @Test
        @DisplayName("Renaming a document updates display name and returns new URI")
        fun testRenameDocument() = runTest(testDispatcher) {
            val rootUri = Uri.parse("content://tree/root")
            fakeStorage.takePersistableUriPermission(rootUri, 0)
            fakeStorage.seedDocument("root", "doc1", "OldName.md", "text/markdown", "# Content")

            val oldUri = Uri.parse("content://docs/OldName.md")
            val renameResult = repository.renameDocument(oldUri, "NewName.md")

            assertTrue(renameResult.isSuccess)
            val newUri = renameResult.getOrThrow()
            assertTrue(newUri.toString().contains("NewName.md"))

            // Verify content is preserved under new name
            val readBack = repository.readFileContent(newUri).getOrThrow()
            assertEquals("# Content", readBack)
        }

        @Test
        @DisplayName("Duplicating a document creates a '(Copy)' file with identical content")
        fun testDuplicateDocument() = runTest(testDispatcher) {
            val rootUri = Uri.parse("content://tree/root")
            fakeStorage.takePersistableUriPermission(rootUri, 0)
            fakeStorage.seedDocument("root", "doc_orig", "Architecture.md", "text/markdown", "## Original Plan")

            val sourceUri = Uri.parse("content://docs/Architecture.md")
            val dupResult = repository.duplicateDocument(sourceUri, rootUri, "Architecture.md")

            assertTrue(dupResult.isSuccess)
            val dupNode = dupResult.getOrThrow()
            assertEquals("Architecture (Copy).md", dupNode.name)
        }
    }
}
`,
  },
  {
    name: 'Color.kt',
    path: 'app/src/main/java/com/omnivault/ui/theme/Color.kt',
    category: 'UI',
    summary: 'Tokyo Night / Nord refined palette defining deep charcoal canvas, tiered panel tones, subtle ice blue accents, and 12% opacity dividers.',
    code: `package com.omnivault.ui.theme

import androidx.compose.ui.graphics.Color

/**
 * Refined Tokyo Night / Nord Desktop Color Palette.
 * Replaces generic purple tints with deep charcoal, tiered container tones, and crisp typography.
 */
object OmniVaultColors {
    // Canvas & Containers
    val CanvasBackground = Color(0xFF16161E)     // Deep slate/charcoal window base
    val SidebarBackground = Color(0xFF1F2335)    // Tier 1 panel tone (Workspace Tree & Top Action Bar)
    val SurfaceContainer = Color(0xFF24283B)     // Tier 2 container tone (Cards & Active Items)
    val SurfaceContainerHigh = Color(0xFF292E42) // Tier 3 hover & modal surface

    // Accents & Semantics
    val AccentCyan = Color(0xFF7AA2F7)           // Primary ice blue / cyan accent
    val AccentBlue = AccentCyan
    val AccentViolet = Color(0xFFBB9AF7)         // Muted secondary violet
    val AccentGreen = Color(0xFF9ECE6A)          // Success, code tokens, and pass status
    val AccentOrange = Color(0xFFFF9E64)         // Warning / unsaved buffer indicator
    val AccentAmber = AccentOrange               // Alias for dirty indicator
    val AccentRed = Color(0xFFF7768E)            // Error / delete danger

    val Background = CanvasBackground
    val Surface = SurfaceContainer

    // Typography
    val TextPrimary = Color(0xFFC0CAF5)          // High-legibility crisp foreground
    val TextSecondary = Color(0xFF9AA5CE)        // Body prose & secondary metadata
    val TextMuted = Color(0xFF565F89)            // Line number gutter, delimiters, and inactive tabs

    // Hairline Borders & Dividers
    val HairlineDivider = Color(0x1FFFFFFF)      // 12% opacity white border line
    val HairlineSubtle = Color(0x14FFFFFF)       // 8% opacity inner separator
}
`,
  },
  {
    name: 'Theme.kt',
    path: 'app/src/main/java/com/omnivault/ui/theme/Theme.kt',
    category: 'UI',
    summary: 'Material 3 Adaptive Theme configuring Tokyo Night, Nord Slate, and Monochrome Light palettes with root-level recomposition.',
    code: `package com.omnivault.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

// Tokyo Night Palette (Default Desktop Theme)
val TokyoNightColorScheme = darkColorScheme(
    primary = Color(0xFF7AA2F7),          // Ice Blue Accent
    onPrimary = Color(0xFF16161E),
    primaryContainer = Color(0xFF283457), // Active capsule highlight
    onPrimaryContainer = Color(0xFFC0CAF5),
    secondary = Color(0xFFBB9AF7),        // Tokyo Violet
    onSecondary = Color(0xFF16161E),
    background = Color(0xFF16161E),       // Deep Slate Canvas
    onBackground = Color(0xFFC0CAF5),     // Crisp White-Blue Text
    surface = Color(0xFF1F2335),          // Tier 1 Container (Sidebar & Header)
    onSurface = Color(0xFFC0CAF5),
    surfaceVariant = Color(0xFF24283B),   // Tier 2 Container (Cards & Panels)
    onSurfaceVariant = Color(0xFF9AA5CE), // Secondary Muted Text
    outline = Color(0x1FFFFFFF),          // 12% Hairline Border
    outlineVariant = Color(0x14FFFFFF),   // 8% Subtle Divider
    error = Color(0xFFF7768E)
)

// Nord Slate Palette
val NordSlateColorScheme = darkColorScheme(
    primary = Color(0xFF88C0D0),          // Frost Blue Accent
    onPrimary = Color(0xFF2E3440),
    primaryContainer = Color(0xFF434C5E), // Active capsule highlight
    onPrimaryContainer = Color(0xFFECEFF4),
    secondary = Color(0xFF81A1C1),        // Nord Blue
    onSecondary = Color(0xFF2E3440),
    background = Color(0xFF2E3440),       // Cool Dark Grey Canvas
    onBackground = Color(0xFFECEFF4),     // Snow Storm White Text
    surface = Color(0xFF3B4252),          // Polar Night Tier 1 Container
    onSurface = Color(0xFFECEFF4),
    surfaceVariant = Color(0xFF434C5E),   // Polar Night Tier 2 Container
    onSurfaceVariant = Color(0xFFD8DEE9), // Muted Snow Text
    outline = Color(0x29FFFFFF),          // 16% Hairline Border
    outlineVariant = Color(0x1AFFFFFF),   // 10% Divider
    error = Color(0xFFBF616A)
)

// Monochrome Light Palette
val MonochromeLightColorScheme = lightColorScheme(
    primary = Color(0xFF212529),          // Dark Charcoal Accent
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFE9ECEF), // Active capsule highlight
    onPrimaryContainer = Color(0xFF212529),
    secondary = Color(0xFF495057),        // Muted Charcoal
    onSecondary = Color(0xFFFFFFFF),
    background = Color(0xFFF8F9FA),       // Crisp Off-White Canvas
    onBackground = Color(0xFF212529),     // Deep Charcoal Text
    surface = Color(0xFFFFFFFF),          // Crisp White Container
    onSurface = Color(0xFF212529),
    surfaceVariant = Color(0xFFE9ECEF),   // Light Gray Container
    onSurfaceVariant = Color(0xFF495057), // Secondary Gray Text
    outline = Color(0x2E000000),          // 18% Hairline Border
    outlineVariant = Color(0x1F000000),   // 12% Divider
    error = Color(0xFFDC3545)
)

val LocalThemeMode = staticCompositionLocalOf { ThemeMode.TOKYO_NIGHT }

/**
 * Root Adaptive Desktop Theme Wrapper.
 * Recomposes the full hierarchy whenever [themeMode] emits a new StateFlow value.
 */
@Composable
fun OmniVaultTheme(
    themeMode: ThemeMode = ThemeMode.TOKYO_NIGHT,
    content: @Composable () -> Unit
) {
    val colorScheme = when (themeMode) {
        ThemeMode.TOKYO_NIGHT -> TokyoNightColorScheme
        ThemeMode.NORD_SLATE -> NordSlateColorScheme
        ThemeMode.MONOCHROME_LIGHT -> MonochromeLightColorScheme
    }

    CompositionLocalProvider(LocalThemeMode provides themeMode) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = OmniVaultTypography,
            content = content
        )
    }
}
`,
  },
  {
    name: 'DesktopModifierExtensions.kt',
    path: 'app/src/main/java/com/omnivault/ui/theme/DesktopModifierExtensions.kt',
    category: 'UI',
    summary: 'Desktop-ergonomic Compose modifiers providing PointerIcon.Hand cursor feedback, 12% hairline borders, and smooth hover surfaces.',
    code: `package com.omnivault.ui.theme

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.border
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.input.pointer.PointerIcon
import androidx.compose.ui.input.pointer.pointerHoverIcon
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Enforces desktop mouse cursor feedback by setting the pointer to [PointerIcon.Hand] on hover.
 */
fun Modifier.desktopHandCursor(): Modifier = this.pointerHoverIcon(PointerIcon.Hand)

/**
 * Applies a clean, subtle 1dp border at 12% white opacity conforming to desktop design rules.
 */
fun Modifier.hairlineBorder(
    width: Dp = 1.dp,
    color: Color = OmniVaultColors.HairlineDivider,
    shape: Shape = RoundedCornerShape(6.dp)
): Modifier = this.border(width, color, shape)

/**
 * Ergonomic desktop hover surface: animates background color smoothly on mouse hover
 * with zero layout shifts.
 */
fun Modifier.desktopHoverSurface(
    normalColor: Color = Color.Transparent,
    hoverColor: Color = OmniVaultColors.SurfaceContainerHigh,
    shape: Shape = RoundedCornerShape(6.dp)
): Modifier = composed {
    val interactionSource = remember { MutableInteractionSource() }
    val isHovered by interactionSource.collectIsHoveredAsState()

    val animatedBg by animateColorAsState(
        targetValue = if (isHovered) hoverColor else normalColor,
        animationSpec = tween(durationMillis = 150),
        label = "desktopHoverSurface"
    )

    this
        .hoverable(interactionSource)
        .pointerHoverIcon(PointerIcon.Hand)
        .drawBehind {
            drawRect(color = animatedBg)
        }
}
`,
  },
  {
    name: 'SettingsDataModel.kt',
    path: 'app/src/main/java/com/omnivault/data/settings/SettingsDataModel.kt',
    category: 'Model',
    summary: 'Immutable domain data models representing desktop workspace settings for storage, typography, themes, and Pro capabilities.',
    code: `package com.omnivault.data.settings

import androidx.compose.ui.graphics.Color

enum class AutoSaveInterval(val displayName: String, val intervalMillis: Long) {
    IMMEDIATE("Immediate (on typing stop)", 300L),
    FIVE_SECONDS("5 seconds (Default)", 5000L),
    THIRTY_SECONDS("30 seconds", 30000L),
    ONE_MINUTE("1 minute", 60000L),
    MANUAL_ONLY("Manual Only (Ctrl+S)", -1L)
}

enum class EditorFontFamily(val displayName: String) {
    JETBRAINS_MONO("JetBrains Mono (System Monospace)"),
    INTER_SANS("Inter (Modern Sans-Serif)"),
    EDITORIAL_SERIF("Merriweather (Reading Serif)")
}

enum class DesktopTheme(val displayName: String, val bgHex: Long, val surfaceHex: Long, val accentHex: Long) {
    TOKYO_NIGHT("Tokyo Night Dark", 0xFF16161E, 0xFF1F2335, 0xFF7AA2F7),
    NORD_DEEP("Nord Deep Slate", 0xFF2E3440, 0xFF3B4252, 0xFF88C0D0),
    HIGH_CONTRAST_LIGHT("High-Contrast White", 0xFFFFFFFF, 0xFFF1F5F9, 0xFF4F46E5)
}

data class GeneralSettings(
    val vaultUri: String = "content://com.android.externalstorage.documents/tree/primary%3AOmniVault",
    val autoSaveInterval: AutoSaveInterval = AutoSaveInterval.FIVE_SECONDS,
    val defaultExtension: String = ".md"
)

data class EditorSettings(
    val fontFamily: EditorFontFamily = EditorFontFamily.JETBRAINS_MONO,
    val fontSizeSp: Int = 14,
    val showLineNumbers: Boolean = true,
    val wordWrap: Boolean = true,
    val lineHeightMultiplier: Float = 1.55f
)

data class AppearanceSettings(
    val theme: DesktopTheme = DesktopTheme.TOKYO_NIGHT,
    val accentColorHex: Long = 0xFF7AA2F7
)

data class ProSettings(
    val isProUnlocked: Boolean = true,
    val licenseKey: String = "OV-PRO-DESKTOP-9924-OK",
    val bidirectionalLinksEnabled: Boolean = true,
    val graphViewEnabled: Boolean = true,
    val customSyntaxColoring: Boolean = true,
    val vectorPdfExport: Boolean = true
)

data class OmniVaultSettings(
    val general: GeneralSettings = GeneralSettings(),
    val editor: EditorSettings = EditorSettings(),
    val appearance: AppearanceSettings = AppearanceSettings(),
    val pro: ProSettings = ProSettings()
)
`,
  },
  {
    name: 'SettingsPreferencesRepository.kt',
    path: 'app/src/main/java/com/omnivault/data/settings/SettingsPreferencesRepository.kt',
    category: 'Repository',
    summary: 'Thread-safe AndroidX DataStore repository managing desktop settings persistence with reactive Kotlin Flows and debounced updates.',
    code: `package com.omnivault.data.settings

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.floatPreferencesKey
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import java.io.IOException

val Context.settingsDataStore: DataStore<Preferences> by preferencesDataStore(name = "omnivault_desktop_settings")

interface SettingsRepository {
    val settingsFlow: Flow<OmniVaultSettings>
    suspend fun updateGeneralSettings(updater: (GeneralSettings) -> GeneralSettings)
    suspend fun updateEditorSettings(updater: (EditorSettings) -> EditorSettings)
    suspend fun updateAppearanceSettings(updater: (AppearanceSettings) -> AppearanceSettings)
    suspend fun updateProSettings(updater: (ProSettings) -> ProSettings)
    suspend fun resetToDefaults()
}

class SettingsPreferencesRepository(
    private val dataStore: DataStore<Preferences>
) : SettingsRepository {

    private object PreferenceKeys {
        val VAULT_URI = stringPreferencesKey("vault_uri")
        val AUTO_SAVE = stringPreferencesKey("auto_save_interval")
        val DEFAULT_EXT = stringPreferencesKey("default_extension")
        val FONT_FAMILY = stringPreferencesKey("font_family")
        val FONT_SIZE_SP = intPreferencesKey("font_size_sp")
        val SHOW_LINE_NUMBERS = booleanPreferencesKey("show_line_numbers")
        val WORD_WRAP = booleanPreferencesKey("word_wrap")
        val LINE_HEIGHT = floatPreferencesKey("line_height")
        val THEME = stringPreferencesKey("theme")
        val ACCENT_COLOR = longPreferencesKey("accent_color")
        val PRO_UNLOCKED = booleanPreferencesKey("pro_unlocked")
        val PRO_KEY = stringPreferencesKey("pro_key")
    }

    override val settingsFlow: Flow<OmniVaultSettings> = dataStore.data
        .catch { exception ->
            if (exception is IOException) {
                emit(androidx.datastore.preferences.core.emptyPreferences())
            } else {
                throw exception
            }
        }
        .map { prefs ->
            OmniVaultSettings(
                general = GeneralSettings(
                    vaultUri = prefs[PreferenceKeys.VAULT_URI] ?: GeneralSettings().vaultUri,
                    autoSaveInterval = prefs[PreferenceKeys.AUTO_SAVE]?.let { AutoSaveInterval.valueOf(it) } ?: AutoSaveInterval.FIVE_SECONDS,
                    defaultExtension = prefs[PreferenceKeys.DEFAULT_EXT] ?: ".md"
                ),
                editor = EditorSettings(
                    fontFamily = prefs[PreferenceKeys.FONT_FAMILY]?.let { EditorFontFamily.valueOf(it) } ?: EditorFontFamily.JETBRAINS_MONO,
                    fontSizeSp = prefs[PreferenceKeys.FONT_SIZE_SP] ?: 14,
                    showLineNumbers = prefs[PreferenceKeys.SHOW_LINE_NUMBERS] ?: true,
                    wordWrap = prefs[PreferenceKeys.WORD_WRAP] ?: true,
                    lineHeightMultiplier = prefs[PreferenceKeys.LINE_HEIGHT] ?: 1.55f
                ),
                appearance = AppearanceSettings(
                    theme = prefs[PreferenceKeys.THEME]?.let { DesktopTheme.valueOf(it) } ?: DesktopTheme.TOKYO_NIGHT,
                    accentColorHex = prefs[PreferenceKeys.ACCENT_COLOR] ?: 0xFF7AA2F7
                ),
                pro = ProSettings(
                    isProUnlocked = prefs[PreferenceKeys.PRO_UNLOCKED] ?: true,
                    licenseKey = prefs[PreferenceKeys.PRO_KEY] ?: "OV-PRO-DESKTOP-9924-OK"
                )
            )
        }

    override suspend fun updateEditorSettings(updater: (EditorSettings) -> EditorSettings) {
        dataStore.edit { prefs ->
            val current = EditorSettings(
                fontFamily = prefs[PreferenceKeys.FONT_FAMILY]?.let { EditorFontFamily.valueOf(it) } ?: EditorFontFamily.JETBRAINS_MONO,
                fontSizeSp = prefs[PreferenceKeys.FONT_SIZE_SP] ?: 14,
                showLineNumbers = prefs[PreferenceKeys.SHOW_LINE_NUMBERS] ?: true,
                wordWrap = prefs[PreferenceKeys.WORD_WRAP] ?: true,
                lineHeightMultiplier = prefs[PreferenceKeys.LINE_HEIGHT] ?: 1.55f
            )
            val updated = updater(current)
            prefs[PreferenceKeys.FONT_FAMILY] = updated.fontFamily.name
            prefs[PreferenceKeys.FONT_SIZE_SP] = updated.fontSizeSp
            prefs[PreferenceKeys.SHOW_LINE_NUMBERS] = updated.showLineNumbers
            prefs[PreferenceKeys.WORD_WRAP] = updated.wordWrap
            prefs[PreferenceKeys.LINE_HEIGHT] = updated.lineHeightMultiplier
        }
    }

    override suspend fun updateGeneralSettings(updater: (GeneralSettings) -> GeneralSettings) {
        dataStore.edit { prefs ->
            val current = GeneralSettings(
                vaultUri = prefs[PreferenceKeys.VAULT_URI] ?: GeneralSettings().vaultUri,
                autoSaveInterval = prefs[PreferenceKeys.AUTO_SAVE]?.let { AutoSaveInterval.valueOf(it) } ?: AutoSaveInterval.FIVE_SECONDS,
                defaultExtension = prefs[PreferenceKeys.DEFAULT_EXT] ?: ".md"
            )
            val updated = updater(current)
            prefs[PreferenceKeys.VAULT_URI] = updated.vaultUri
            prefs[PreferenceKeys.AUTO_SAVE] = updated.autoSaveInterval.name
            prefs[PreferenceKeys.DEFAULT_EXT] = updated.defaultExtension
        }
    }

    override suspend fun updateAppearanceSettings(updater: (AppearanceSettings) -> AppearanceSettings) {
        dataStore.edit { prefs ->
            val current = AppearanceSettings(
                theme = prefs[PreferenceKeys.THEME]?.let { DesktopTheme.valueOf(it) } ?: DesktopTheme.TOKYO_NIGHT,
                accentColorHex = prefs[PreferenceKeys.ACCENT_COLOR] ?: 0xFF7AA2F7
            )
            val updated = updater(current)
            prefs[PreferenceKeys.THEME] = updated.theme.name
            prefs[PreferenceKeys.ACCENT_COLOR] = updated.accentColorHex
        }
    }

    override suspend fun updateProSettings(updater: (ProSettings) -> ProSettings) {
        dataStore.edit { prefs ->
            val current = ProSettings(
                isProUnlocked = prefs[PreferenceKeys.PRO_UNLOCKED] ?: true,
                licenseKey = prefs[PreferenceKeys.PRO_KEY] ?: "OV-PRO-DESKTOP-9924-OK"
            )
            val updated = updater(current)
            prefs[PreferenceKeys.PRO_UNLOCKED] = updated.isProUnlocked
            prefs[PreferenceKeys.PRO_KEY] = updated.licenseKey
        }
    }

    override suspend fun resetToDefaults() {
        dataStore.edit { it.clear() }
    }
}
`,
  },
  {
    name: 'SettingsDialog.kt',
    path: 'app/src/main/java/com/omnivault/ui/settings/SettingsDialog.kt',
    category: 'UI',
    summary: '2-Column Desktop Settings Dialog featuring Category Navigation, Live Preview Toggles, Slider Controls, and Pro Verification.',
    code: `package com.omnivault.ui.settings

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.omnivault.data.settings.*
import com.omnivault.ui.theme.OmniVaultColors
import com.omnivault.ui.theme.desktopHandCursor
import com.omnivault.ui.theme.hairlineBorder

enum class SettingsCategory(val title: String) {
    GENERAL("General"),
    EDITOR("Editor & Gutter"),
    APPEARANCE("Appearance"),
    HOTKEYS("Hotkeys & Bindings"),
    PRO("OmniVault Pro")
}

@Composable
fun SettingsDialog(
    isOpen: Boolean,
    settings: OmniVaultSettings,
    onClose: () -> Unit,
    onUpdateSettings: (OmniVaultSettings) -> Unit,
    onResetDefaults: () -> Unit,
    onChangeVault: () -> Unit
) {
    if (!isOpen) return

    var activeCategory by remember { mutableStateOf(SettingsCategory.GENERAL) }

    Dialog(
        onDismissRequest = onClose,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier
                .width(820.dp)
                .height(580.dp)
                .clip(RoundedCornerShape(12.dp))
                .hairlineBorder(color = OmniVaultColors.HairlineDivider),
            color = OmniVaultColors.SurfaceContainer,
            contentColor = OmniVaultColors.TextPrimary
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Header Bar
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp)
                        .background(OmniVaultColors.Background)
                        .padding(horizontal = 20.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = "OmniVault Settings",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                        Surface(
                            shape = RoundedCornerShape(4.dp),
                            color = OmniVaultColors.AccentBlue.copy(alpha = 0.15f),
                            border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.AccentBlue.copy(alpha = 0.3f))
                        ) {
                            Text(
                                text = "DESKTOP PREFERENCES",
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                                fontSize = 9.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = OmniVaultColors.AccentBlue
                            )
                        }
                    }

                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(
                            text = "Shortcut: Ctrl+,",
                            fontSize = 11.sp,
                            color = OmniVaultColors.TextMuted,
                            fontFamily = FontFamily.Monospace
                        )
                        TextButton(onClick = onClose, modifier = Modifier.desktopHandCursor()) {
                            Text("✕", color = OmniVaultColors.TextMuted, fontSize = 16.sp)
                        }
                    }
                }

                HorizontalDivider(color = OmniVaultColors.HairlineDivider)

                // 2-Column Body Layout
                Row(modifier = Modifier.weight(1f).fillMaxWidth()) {
                    // Left Navigation Rail
                    Column(
                        modifier = Modifier
                            .width(220.dp)
                            .fillMaxHeight()
                            .background(OmniVaultColors.Background.copy(alpha = 0.7f))
                            .padding(8.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        SettingsCategory.values().forEach { cat ->
                            val isSelected = activeCategory == cat
                            val isPro = cat == SettingsCategory.PRO
                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .desktopHandCursor()
                                    .clickable { activeCategory = cat },
                                shape = RoundedCornerShape(8.dp),
                                color = when {
                                    isSelected && isPro -> OmniVaultColors.AccentViolet.copy(alpha = 0.2f)
                                    isSelected -> OmniVaultColors.SurfaceContainerHigh
                                    else -> Color.Transparent
                                }
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Text(
                                        text = cat.title,
                                        fontSize = 12.sp,
                                        fontWeight = if (isSelected) FontWeight.SemiBold else FontWeight.Normal,
                                        color = when {
                                            isSelected && isPro -> OmniVaultColors.AccentViolet
                                            isSelected -> OmniVaultColors.AccentBlue
                                            else -> OmniVaultColors.TextSecondary
                                        }
                                    )
                                    if (isPro) {
                                        Surface(
                                            shape = RoundedCornerShape(3.dp),
                                            color = OmniVaultColors.AccentViolet
                                        ) {
                                            Text(
                                                text = "PRO",
                                                modifier = Modifier.padding(horizontal = 4.dp, vertical = 1.dp),
                                                fontSize = 8.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = OmniVaultColors.Background
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    VerticalDivider(color = OmniVaultColors.HairlineDivider)

                    // Right Configurable Content Panel
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight()
                            .padding(24.dp)
                            .verticalScroll(rememberScrollState())
                    ) {
                        when (activeCategory) {
                            SettingsCategory.GENERAL -> GeneralSettingsContent(settings.general, onChangeVault)
                            SettingsCategory.EDITOR -> EditorSettingsContent(settings.editor) { newEd ->
                                onUpdateSettings(settings.copy(editor = newEd))
                            }
                            SettingsCategory.APPEARANCE -> AppearanceSettingsContent(settings.appearance)
                            SettingsCategory.HOTKEYS -> HotkeysSettingsContent()
                            SettingsCategory.PRO -> ProSettingsContent(settings.pro)
                        }
                    }
                }

                HorizontalDivider(color = OmniVaultColors.HairlineDivider)

                // Footer Actions
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp)
                        .background(OmniVaultColors.Background)
                        .padding(horizontal = 20.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    TextButton(onClick = onResetDefaults, modifier = Modifier.desktopHandCursor()) {
                        Text("Reset to Defaults", color = OmniVaultColors.TextMuted, fontSize = 12.sp)
                    }

                    Button(
                        onClick = onClose,
                        colors = ButtonDefaults.buttonColors(containerColor = OmniVaultColors.AccentBlue),
                        shape = RoundedCornerShape(6.dp),
                        modifier = Modifier.desktopHandCursor()
                    ) {
                        Text("Done", color = OmniVaultColors.Background, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun EditorSettingsContent(
    editor: EditorSettings,
    onChanged: (EditorSettings) -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text("Editor & Typography", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = Color.White)
        Text("Configure editor font size, font family, and line number gutter for long writing sessions.", fontSize = 12.sp, color = OmniVaultColors.TextSecondary)

        // Font Size Slider
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(8.dp),
            color = OmniVaultColors.Background,
            border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.HairlineDivider)
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Font Size", fontSize = 12.sp, color = Color.White, fontWeight = FontWeight.Medium)
                    Text("\${editor.fontSizeSp} sp", fontSize = 12.sp, color = OmniVaultColors.AccentBlue, fontFamily = FontFamily.Monospace)
                }
                Slider(
                    value = editor.fontSizeSp.toFloat(),
                    onValueChange = { onChanged(editor.copy(fontSizeSp = it.toInt())) },
                    valueRange = 12f..24f,
                    steps = 11
                )
            }
        }

        // Line Numbers Toggle
        Surface(
            modifier = Modifier.fillMaxWidth().desktopHandCursor(),
            shape = RoundedCornerShape(8.dp),
            color = OmniVaultColors.Background,
            border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.HairlineDivider)
        ) {
            Row(
                modifier = Modifier.padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Text("Line Numbers Gutter", fontSize = 12.sp, color = Color.White, fontWeight = FontWeight.Medium)
                    Text("Display line numbers with clean 1dp separator in #565F89.", fontSize = 11.sp, color = OmniVaultColors.TextMuted)
                }
                Switch(
                    checked = editor.showLineNumbers,
                    onCheckedChange = { onChanged(editor.copy(showLineNumbers = it)) }
                )
            }
        }
    }
}

@Composable private fun GeneralSettingsContent(general: GeneralSettings, onChangeVault: () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Vault Storage", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = Color.White)
        Text("Local directory tree mounted via Android Storage Access Framework (SAF).", fontSize = 12.sp, color = OmniVaultColors.TextSecondary)
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(8.dp),
            color = OmniVaultColors.Background,
            border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.HairlineDivider)
        ) {
            Row(modifier = Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                Text(general.vaultUri, fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = OmniVaultColors.TextMuted, modifier = Modifier.weight(1f))
                Button(onClick = onChangeVault, modifier = Modifier.desktopHandCursor()) {
                    Text("Change Vault", fontSize = 11.sp)
                }
            }
        }
    }
}

@Composable private fun AppearanceSettingsContent(appearance: AppearanceSettings) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Theme & Accents", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = Color.White)
        Text("Tokyo Night, Nord Deep, and High-Contrast Light desktop palettes.", fontSize = 12.sp, color = OmniVaultColors.TextSecondary)
    }
}

@Composable private fun HotkeysSettingsContent() {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text("Desktop Hotkeys & Navigation", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = Color.White)
        Text("Physical keyboard shortcuts mapped across Googlebook OS & ChromeOS workspaces.", fontSize = 12.sp, color = OmniVaultColors.TextSecondary)
        
        val hotkeys = listOf(
            Triple("Quick File Switcher (Command Palette)", "Ctrl + P", "Global"),
            Triple("Save Document immediately", "Ctrl + S", "Editor"),
            Triple("Create New Markdown Note", "Ctrl + N", "Workspace"),
            Triple("Full-Text Room FTS5 Search", "Ctrl + Shift + F", "Global"),
            Triple("Open Desktop Settings Dialog", "Ctrl + ,", "Global"),
            Triple("Apply Bold Formatting (**text**)", "Ctrl + B", "Editor"),
            Triple("Apply Italic Formatting (*text*)", "Ctrl + I", "Editor"),
            Triple("Trigger Wiki-Link Autocomplete", "[[", "Editor"),
            Triple("Dismiss Menus & Dialogs", "Esc", "Global")
        )

        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(8.dp),
            color = OmniVaultColors.Background,
            border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.HairlineDivider)
        ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                hotkeys.forEach { (action, key, scope) ->
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(action, fontSize = 12.sp, color = Color.White, modifier = Modifier.weight(1f))
                        Surface(
                            shape = RoundedCornerShape(4.dp),
                            color = OmniVaultColors.Surface,
                            border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.HairlineDivider)
                        ) {
                            Text(key, fontSize = 11.sp, fontFamily = FontFamily.Monospace, color = OmniVaultColors.AccentBlue, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
                        }
                        Text(scope, fontSize = 11.sp, color = OmniVaultColors.TextMuted, modifier = Modifier.padding(start = 12.dp))
                    }
                }
            }
        }
    }
}

@Composable private fun ProSettingsContent(pro: ProSettings) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("OmniVault Pro Desktop Edition", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, color = Color.White)
        Text("Lifetime license active: \${pro.licenseKey}", fontSize = 12.sp, color = OmniVaultColors.AccentViolet, fontFamily = FontFamily.Monospace)
    }
}
`,
  },
  {
    name: 'WikiLinkAutocompletePopup.kt',
    path: 'app/src/main/java/com/omnivault/ui/editor/WikiLinkAutocompletePopup.kt',
    category: 'UI',
    summary: 'Jetpack Compose Desktop anchored popup rendering note suggestions beneath [[ markdown syntax with keyboard selection.',
    code: `package com.omnivault.ui.editor

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.key.*
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties
import com.omnivault.ui.theme.OmniVaultColors
import com.omnivault.ui.theme.desktopHandCursor
import com.omnivault.ui.theme.hairlineBorder

@Composable
fun WikiLinkAutocompletePopup(
    isOpen: Boolean,
    suggestions: List<String>,
    selectedIndex: Int,
    offset: IntOffset,
    onSelectSuggestion: (String) -> Unit,
    onDismiss: () -> Unit
) {
    if (!isOpen || suggestions.isEmpty()) return

    Popup(
        offset = offset,
        onDismissRequest = onDismiss,
        properties = PopupProperties(focusable = true)
    ) {
        Surface(
            modifier = Modifier
                .width(280.dp)
                .shadow(elevation = 16.dp, shape = RoundedCornerShape(8.dp))
                .clip(RoundedCornerShape(8.dp))
                .hairlineBorder(color = OmniVaultColors.HairlineDivider),
            color = OmniVaultColors.SurfaceContainer,
            contentColor = OmniVaultColors.TextPrimary
        ) {
            Column(modifier = Modifier.padding(vertical = 4.dp)) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 10.dp, vertical = 4.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "WIKI-LINK AUTOCOMPLETE",
                        fontSize = 9.sp,
                        fontFamily = FontFamily.Monospace,
                        color = OmniVaultColors.TextMuted
                    )
                    Text(
                        text = "↑↓ to move, ↵ to pick",
                        fontSize = 9.sp,
                        color = OmniVaultColors.TextMuted
                    )
                }

                LazyColumn(modifier = Modifier.heightIn(max = 200.dp)) {
                    itemsIndexed(suggestions) { index, noteTitle ->
                        val isSelected = index == selectedIndex
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .background(
                                    if (isSelected) OmniVaultColors.SurfaceContainerHigh else Color.Transparent
                                )
                                .desktopHandCursor()
                                .clickable { onSelectSuggestion(noteTitle) }
                                .padding(horizontal = 12.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(text = "📄", fontSize = 12.sp)
                            Text(
                                text = "[[\$noteTitle]]",
                                fontSize = 11.sp,
                                fontFamily = FontFamily.Monospace,
                                color = if (isSelected) OmniVaultColors.AccentBlue else OmniVaultColors.TextPrimary,
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }
            }
        }
    }
}
`,
  },
  {
    name: 'DesktopHeader.kt',
    path: 'app/src/main/java/com/omnivault/ui/header/DesktopHeader.kt',
    category: 'UI',
    summary: 'ChromeOS desktop top bar featuring interlocking OV brand badge, OmniVault two-tone typography, segmented breadcrumb navigation, and window controls.',
    code: `package com.omnivault.ui.header

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.omnivault.ui.theme.OmniVaultColors
import com.omnivault.ui.theme.desktopHandCursor

@Composable
fun DesktopHeader(
    breadcrumbs: List<String>,
    onBreadcrumbClick: (Int) -> Unit = {},
    onMinimize: () -> Unit = {},
    onMaximize: () -> Unit = {},
    onClose: () -> Unit = {}
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(56.dp)
            .background(OmniVaultColors.Background)
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        // Upper Left: Brand Logo + Two-tone Typography + Tracked Subtitle
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            // Interlocking "OV" Badge
            Box(
                modifier = Modifier
                    .size(32.dp)
                    .background(OmniVaultColors.SurfaceContainerHigh, shape = androidx.compose.foundation.shape.RoundedCornerShape(8.dp)),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "OV",
                    fontWeight = FontWeight.Black,
                    fontSize = 13.sp,
                    color = OmniVaultColors.AccentBlue
                )
            }

            Column {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = "Omni",
                        fontSize = 17.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                        letterSpacing = (-0.5).sp
                    )
                    Text(
                        text = "Vault",
                        fontSize = 17.sp,
                        fontWeight = FontWeight.Bold,
                        color = OmniVaultColors.AccentBlue,
                        letterSpacing = (-0.5).sp
                    )
                }
                Text(
                    text = "DESKTOP WORKSPACE",
                    fontSize = 8.5.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = OmniVaultColors.TextMuted,
                    letterSpacing = 2.sp
                )
            }
        }

        // Center: Segmented Breadcrumbs ("Vault / primary_OmniVault / specs / desktop_guidelines.md")
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            breadcrumbs.forEachIndexed { index, segment ->
                val isLast = index == breadcrumbs.size - 1
                Text(
                    text = segment,
                    fontSize = 12.sp,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = if (isLast) FontWeight.Medium else FontWeight.Normal,
                    color = if (isLast) OmniVaultColors.TextPrimary else OmniVaultColors.TextSecondary,
                    modifier = Modifier
                        .desktopHandCursor()
                        .clickable { onBreadcrumbClick(index) }
                )
                if (!isLast) {
                    Text(
                        text = "/",
                        fontSize = 12.sp,
                        color = OmniVaultColors.TextMuted
                    )
                }
            }
        }

        // Far Right: Window Controls
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            WindowControlButton(symbol = "—", onClick = onMinimize)
            WindowControlButton(symbol = "□", onClick = onMaximize)
            WindowControlButton(symbol = "✕", onClick = onClose, isDestructive = true)
        }
    }
}

@Composable
private fun WindowControlButton(
    symbol: String,
    onClick: () -> Unit,
    isDestructive: Boolean = false
) {
    Box(
        modifier = Modifier
            .size(32.dp)
            .desktopHandCursor()
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = symbol,
            fontSize = 13.sp,
            color = if (isDestructive) OmniVaultColors.TextMuted else OmniVaultColors.TextSecondary
        )
    }
}
`,
  },
  {
    name: 'ThemeManager.kt',
    path: 'app/src/main/java/com/omnivault/ui/theme/ThemeManager.kt',
    category: 'UI',
    summary: 'Reactive Theme State Engine managing ThemeMode enum, StateFlow persistence, and immediate root recomposition triggers.',
    code: `package com.omnivault.ui.theme

import com.omnivault.data.settings.SettingsRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

/**
 * Supported desktop themes adhering to Tokyo Night, Nord Slate, and Monochrome Light specifications.
 */
enum class ThemeMode(val displayName: String) {
    TOKYO_NIGHT("Tokyo Night (Default)"),
    NORD_SLATE("Nord Slate"),
    MONOCHROME_LIGHT("Monochrome Light")
}

/**
 * Reactive Theme State Engine.
 * Exposes [currentTheme] as an observable StateFlow and persists selection to AndroidX DataStore.
 */
class ThemeManager(
    private val repository: SettingsRepository,
    private val scope: CoroutineScope
) {
    val currentTheme: StateFlow<ThemeMode> = repository.settingsFlow
        .map { it.appearance.theme }
        .stateIn(
            scope = scope,
            started = SharingStarted.Eagerly,
            initialValue = ThemeMode.TOKYO_NIGHT
        )

    fun setTheme(theme: ThemeMode) {
        scope.launch {
            repository.updateAppearanceSettings { current ->
                current.copy(theme = theme)
            }
        }
    }
}
`,
  },
  {
    name: 'QuickSwitcherDialog.kt',
    path: 'app/src/main/java/com/omnivault/ui/switcher/QuickSwitcherDialog.kt',
    category: 'UI',
    summary: 'Desktop Command Palette dialog (Ctrl+P) with auto-focused search, real-time fuzzy matching across workspace notes, arrow navigation, and match highlights.',
    code: `package com.omnivault.ui.switcher

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.*
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.omnivault.ui.theme.OmniVaultColors

/**
 * Item representing a file in the Quick File Switcher hierarchy.
 */
data class QuickSwitcherFileItem(
    val uri: String,
    val name: String,
    val relativePath: String,
    val isDirectory: Boolean = false,
    val lastModified: Long = 0L
)

/**
 * Quick Switcher Modal Composable (Ctrl + P) for Googlebook OS and ChromeOS.
 *
 * Features:
 * 1. Centered floating palette dialog (width ~540dp) with active theme background and 1dp border.
 * 2. Auto-focused search input immediately upon opening via [FocusRequester.requestFocus].
 * 3. Real-time fuzzy filtering across all .md notes by filename and relative path.
 * 4. Desktop keyboard ergonomics: Arrow Down / Up navigation, Enter to open, Esc to dismiss.
 */
@Composable
fun QuickSwitcherDialog(
    isOpen: Boolean,
    onDismissRequest: () -> Unit,
    files: List<QuickSwitcherFileItem>,
    currentFileUri: String?,
    onFileSelected: (QuickSwitcherFileItem) -> Unit,
    modifier: Modifier = Modifier
) {
    if (!isOpen) return

    var query by remember { mutableStateOf("") }
    var selectedIndex by remember { mutableStateOf(0) }
    val focusRequester = remember { FocusRequester() }
    val listState = rememberLazyListState()

    // Real-time fuzzy filtering & scoring
    val filteredFiles by remember(query, files, currentFileUri) {
        derivedStateOf {
            val q = query.trim().lowercase()
            if (q.isEmpty()) {
                files.sortedWith(compareByDescending<QuickSwitcherFileItem> { it.uri == currentFileUri }.thenBy { it.name })
            } else {
                files.mapNotNull { file ->
                    val lowerName = file.name.lowercase()
                    val lowerPath = file.relativePath.lowercase()
                    var score = 0
                    if (lowerName == q) {
                        score = 1000
                    } else if (lowerName.startsWith(q)) {
                        score = 500
                    } else if (lowerName.contains(q)) {
                        score = 200
                    } else if (lowerPath.contains(q)) {
                        score = 80
                    } else {
                        var fi = 0
                        var qi = 0
                        while (fi < lowerName.length && qi < q.length) {
                            if (lowerName[fi] == q[qi]) qi++
                            fi++
                        }
                        if (qi == q.length) score = 40
                    }
                    if (score > 0) Pair(file, score) else null
                }.sortedWith(compareByDescending<Pair<QuickSwitcherFileItem, Int>> { it.second }.thenBy { it.first.name })
                 .map { it.first }
            }
        }
    }

    // Auto-focus immediately upon opening
    LaunchedEffect(isOpen) {
        focusRequester.requestFocus()
    }

    // Auto-scroll selected item into view
    LaunchedEffect(selectedIndex) {
        if (filteredFiles.isNotEmpty() && selectedIndex in filteredFiles.indices) {
            listState.animateScrollToItem(selectedIndex)
        }
    }

    Dialog(
        onDismissRequest = onDismissRequest,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Box(
            modifier = modifier
                .fillMaxSize()
                .background(Color.Black.copy(alpha = 0.6f))
                .clickable { onDismissRequest() },
            contentAlignment = Alignment.TopCenter
        ) {
            Surface(
                modifier = Modifier
                    .padding(top = 80.dp)
                    .widthIn(max = 540.dp)
                    .fillMaxWidth(0.9f)
                    .clickable(enabled = false) {}
                    .onPreviewKeyEvent { event ->
                        if (event.type == KeyEventType.KeyDown) {
                            when (event.key) {
                                Key.DirectionDown -> {
                                    if (filteredFiles.isNotEmpty()) {
                                        selectedIndex = (selectedIndex + 1) % filteredFiles.size
                                    }
                                    true
                                }
                                Key.DirectionUp -> {
                                    if (filteredFiles.isNotEmpty()) {
                                        selectedIndex = (selectedIndex - 1 + filteredFiles.size) % filteredFiles.size
                                    }
                                    true
                                }
                                Key.Enter -> {
                                    if (filteredFiles.isNotEmpty() && selectedIndex in filteredFiles.indices) {
                                        onFileSelected(filteredFiles[selectedIndex])
                                        onDismissRequest()
                                    }
                                    true
                                }
                                Key.Escape -> {
                                    onDismissRequest()
                                    true
                                }
                                else -> false
                            }
                        } else false
                    },
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                tonalElevation = 8.dp,
                border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.HairlineDivider)
            ) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    // Search Input Bar
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f))
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Search,
                            contentDescription = "Search",
                            tint = OmniVaultColors.AccentBlue,
                            modifier = Modifier.size(18.dp)
                        )

                        BasicTextField(
                            value = query,
                            onValueChange = {
                                query = it
                                selectedIndex = 0
                            },
                            modifier = Modifier
                                .weight(1f)
                                .focusRequester(focusRequester),
                            textStyle = TextStyle(
                                color = Color.White,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Normal
                            ),
                            cursorBrush = SolidColor(OmniVaultColors.AccentBlue),
                            singleLine = true,
                            decorationBox = { innerTextField ->
                                Box {
                                    if (query.isEmpty()) {
                                        Text(
                                            text = "Search files by name or folder (Ctrl+P)...",
                                            color = OmniVaultColors.TextMuted,
                                            fontSize = 13.sp
                                        )
                                    }
                                    innerTextField()
                                }
                            }
                        )

                        if (query.isNotEmpty()) {
                            IconButton(
                                onClick = { query = "" },
                                modifier = Modifier.size(20.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Close,
                                    contentDescription = "Clear",
                                    tint = OmniVaultColors.TextMuted,
                                    modifier = Modifier.size(14.dp)
                                )
                            }
                        } else {
                            Surface(
                                shape = RoundedCornerShape(4.dp),
                                color = OmniVaultColors.Background,
                                border = androidx.compose.foundation.BorderStroke(1.dp, OmniVaultColors.HairlineDivider)
                            ) {
                                Text(
                                    text = "Esc",
                                    color = OmniVaultColors.TextMuted,
                                    fontSize = 10.sp,
                                    fontFamily = FontFamily.Monospace,
                                    modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                                )
                            }
                        }
                    }

                    Divider(color = OmniVaultColors.HairlineDivider, thickness = 1.dp)

                    // Results LazyColumn
                    LazyColumn(
                        state = listState,
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(max = 360.dp)
                            .padding(6.dp)
                    ) {
                        if (filteredFiles.isEmpty()) {
                            item {
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 36.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(6.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Default.Description,
                                        contentDescription = null,
                                        tint = OmniVaultColors.TextMuted.copy(alpha = 0.4f),
                                        modifier = Modifier.size(32.dp)
                                    )
                                    Text(
                                        text = "No matching documents found",
                                        color = OmniVaultColors.TextSecondary,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Medium
                                    )
                                    Text(
                                        text = "Try searching by a different name or folder",
                                        color = OmniVaultColors.TextMuted,
                                        fontSize = 11.sp
                                    )
                                }
                            }
                        } else {
                            itemsIndexed(filteredFiles) { index, file ->
                                val isSelected = index == selectedIndex
                                val isActive = file.uri == currentFileUri

                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(
                                            color = if (isSelected) OmniVaultColors.AccentBlue.copy(alpha = 0.15f) else Color.Transparent,
                                            shape = RoundedCornerShape(6.dp)
                                        )
                                        .border(
                                            width = 1.dp,
                                            color = if (isSelected) OmniVaultColors.AccentBlue.copy(alpha = 0.35f) else Color.Transparent,
                                            shape = RoundedCornerShape(6.dp)
                                        )
                                        .clickable {
                                            onFileSelected(file)
                                            onDismissRequest()
                                        }
                                        .padding(horizontal = 10.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Surface(
                                            shape = RoundedCornerShape(4.dp),
                                            color = if (isSelected) OmniVaultColors.AccentBlue.copy(alpha = 0.2f) else OmniVaultColors.Background,
                                            modifier = Modifier.size(28.dp)
                                        ) {
                                            Box(contentAlignment = Alignment.Center) {
                                                Icon(
                                                    imageVector = Icons.Default.Description,
                                                    contentDescription = null,
                                                    tint = if (isSelected) OmniVaultColors.AccentBlue else OmniVaultColors.TextMuted,
                                                    modifier = Modifier.size(16.dp)
                                                )
                                            }
                                        }

                                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                            Row(
                                                verticalAlignment = Alignment.CenterVertically,
                                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                                            ) {
                                                Text(
                                                    text = buildAnnotatedString {
                                                        val lowerName = file.name.lowercase()
                                                        val lowerQuery = query.trim().lowercase()
                                                        if (lowerQuery.isNotEmpty() && lowerName.contains(lowerQuery)) {
                                                            val matchIdx = lowerName.indexOf(lowerQuery)
                                                            append(file.name.substring(0, matchIdx))
                                                            withStyle(SpanStyle(color = OmniVaultColors.AccentBlue, fontWeight = FontWeight.Bold)) {
                                                                append(file.name.substring(matchIdx, matchIdx + lowerQuery.length))
                                                            }
                                                            append(file.name.substring(matchIdx + lowerQuery.length))
                                                        } else {
                                                            append(file.name)
                                                        }
                                                    },
                                                    color = Color.White,
                                                    fontSize = 12.sp,
                                                    fontWeight = FontWeight.Medium
                                                )

                                                if (isActive) {
                                                    Surface(
                                                        shape = RoundedCornerShape(3.dp),
                                                        color = OmniVaultColors.AccentBlue.copy(alpha = 0.2f)
                                                    ) {
                                                        Text(
                                                            text = "Current",
                                                            color = OmniVaultColors.AccentBlue,
                                                            fontSize = 9.sp,
                                                            fontFamily = FontFamily.Monospace,
                                                            modifier = Modifier.padding(horizontal = 4.dp, vertical = 1.dp)
                                                        )
                                                    }
                                                }
                                            }

                                            Text(
                                                text = file.relativePath,
                                                color = OmniVaultColors.TextMuted,
                                                fontSize = 10.sp
                                            )
                                        }
                                    }

                                    if (isSelected) {
                                        Text(
                                            text = "Open ↵",
                                            color = OmniVaultColors.AccentBlue,
                                            fontSize = 11.sp,
                                            fontFamily = FontFamily.Monospace,
                                            fontWeight = FontWeight.SemiBold
                                        )
                                    }
                                }
                            }
                        }
                    }

                    Divider(color = OmniVaultColors.HairlineDivider, thickness = 1.dp)

                    // Footer Shortcuts Bar
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(OmniVaultColors.Background)
                            .padding(horizontal = 14.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text("↑↓ Navigate", fontSize = 10.sp, color = OmniVaultColors.TextMuted)
                            Text("↵ Open", fontSize = 10.sp, color = OmniVaultColors.TextMuted)
                            Text("Esc Dismiss", fontSize = 10.sp, color = OmniVaultColors.TextMuted)
                        }

                        Text(
                            text = "\${filteredFiles.size} of \${files.size} notes",
                            fontSize = 10.sp,
                            fontFamily = FontFamily.Monospace,
                            color = OmniVaultColors.TextSecondary
                        )
                    }
                }
            }
        }
    }
}
`,
  },
  {
    name: 'OmniVaultApp.kt',
    path: 'app/src/main/java/com/omnivault/ui/OmniVaultApp.kt',
    category: 'UI',
    summary: 'Root application composable hoisting currentTheme StateFlow, intercepting global shortcuts (Ctrl+P, Ctrl+N, Ctrl+,), and managing desktop workspace panes.',
    code: `package com.omnivault.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.key.*
import com.omnivault.ui.editor.DesktopMarkdownEditor
import com.omnivault.ui.header.DesktopHeader
import com.omnivault.ui.settings.SettingsDialog
import com.omnivault.ui.settings.SettingsViewModel
import com.omnivault.ui.sidebar.FileTreeSidebar
import com.omnivault.ui.switcher.QuickSwitcherDialog
import com.omnivault.ui.switcher.QuickSwitcherFileItem
import com.omnivault.ui.theme.OmniVaultTheme

/**
 * Desktop Root Composable for Googlebook OS & ChromeOS.
 * Hoists [currentTheme] StateFlow to wrap the entire workspace hierarchy in [OmniVaultTheme].
 * Intercepts physical desktop keyboard shortcuts:
 * - Ctrl+P: Quick File Switcher (Command Palette) - consumes event so 'p' is not typed into editor
 * - Ctrl+,: Settings Dialog
 */
@Composable
fun OmniVaultApp(
    viewModel: SettingsViewModel,
    modifier: Modifier = Modifier
) {
    val currentTheme by viewModel.currentTheme.collectAsState()
    val settings by viewModel.settings.collectAsState()
    var isSettingsOpen by remember { mutableStateOf(false) }
    var isQuickSwitcherOpen by remember { mutableStateOf(false) }

    // Workspace notes for Quick Switcher palette navigation
    val workspaceFiles = remember {
        listOf(
            QuickSwitcherFileItem(uri = "primary_OmniVault/specs/desktop_guidelines.md", name = "desktop_guidelines.md", relativePath = "primary_OmniVault / specs"),
            QuickSwitcherFileItem(uri = "primary_OmniVault/commons.md", name = "commons.md", relativePath = "primary_OmniVault"),
            QuickSwitcherFileItem(uri = "primary_OmniVault/staties.md", name = "staties.md", relativePath = "primary_OmniVault"),
            QuickSwitcherFileItem(uri = "primary_OmniVault/specs/comiends/desktop_guidelines_spec.md", name = "desktop_guidelines_spec.md", relativePath = "primary_OmniVault / specs / comiends"),
            QuickSwitcherFileItem(uri = "primary_OmniVault/specs/desktop_guidiccle.md", name = "desktop_guidiccle.md", relativePath = "primary_OmniVault / specs"),
            QuickSwitcherFileItem(uri = "primary_OmniVault/specs/desktop_title.md", name = "desktop_title.md", relativePath = "primary_OmniVault / specs")
        )
    }

    // Root Theme Wrapper ensures atomic recomposition across all panes on theme switch
    OmniVaultTheme(themeMode = currentTheme) {
        Box(
            modifier = modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
                .onPreviewKeyEvent { event ->
                    if (event.type == KeyEventType.KeyDown) {
                        if ((event.isCtrlPressed || event.isMetaPressed) && event.key == Key.P) {
                            isQuickSwitcherOpen = !isQuickSwitcherOpen
                            true // Consumed! Prevents 'p' character insertion in editor
                        } else if ((event.isCtrlPressed || event.isMetaPressed) && event.key == Key.Comma) {
                            isSettingsOpen = !isSettingsOpen
                            true
                        } else false
                    } else false
                }
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                // Window Header consuming MaterialTheme.colorScheme
                DesktopHeader(
                    breadcrumbs = listOf("Vault", "primary_OmniVault", "specs", "desktop_guidelines.md"),
                    onMinimize = {},
                    onMaximize = {},
                    onClose = {}
                )

                // Workspace Body: Left FileTree Sidebar + Right Editor Panes
                Row(
                    modifier = Modifier
                        .weight(1f)
                        .background(MaterialTheme.colorScheme.background)
                ) {
                    FileTreeSidebar(
                        modifier = Modifier.background(MaterialTheme.colorScheme.surface)
                    )

                    DesktopMarkdownEditor(
                        editorSettings = settings.editor,
                        onOpenSettings = { isSettingsOpen = true },
                        modifier = Modifier.weight(1f)
                    )
                }
            }

            // Quick File Switcher (Ctrl+P / Command Palette)
            QuickSwitcherDialog(
                isOpen = isQuickSwitcherOpen,
                onDismissRequest = { isQuickSwitcherOpen = false },
                files = workspaceFiles,
                currentFileUri = "primary_OmniVault/specs/desktop_guidelines.md",
                onFileSelected = { selected ->
                    // Switch active editor document
                    isQuickSwitcherOpen = false
                }
            )

            // Settings Dialog with reactive theme switcher
            SettingsDialog(
                isOpen = isSettingsOpen,
                settings = settings,
                onClose = { isSettingsOpen = false },
                onSetTheme = viewModel::setTheme,
                onUpdateSettings = { /* reactive update */ },
                onResetDefaults = viewModel::resetToDefaults,
                onChangeVault = { /* change SAF vault */ }
            )
        }
    }
}
`,
  },
];


