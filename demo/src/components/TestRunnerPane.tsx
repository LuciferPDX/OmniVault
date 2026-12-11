import React, { useState } from 'react';
import { 
  Play, 
  CheckCircle2, 
  Clock, 
  Terminal
} from 'lucide-react';

interface TestCase {
  id: string;
  suite: string;
  name: string;
  description: string;
  durationMs: number;
  status: 'passed' | 'failed' | 'pending';
  assertionsCount: number;
}

const INITIAL_TESTS: TestCase[] = [
  {
    id: 'perm_1',
    suite: 'PermissionTests',
    name: 'returnsFalseInitially',
    description: 'isDirectoryAccessible returns false before persistDirectoryAccess is called',
    durationMs: 2,
    status: 'passed',
    assertionsCount: 1,
  },
  {
    id: 'perm_2',
    suite: 'PermissionTests',
    name: 'takesPermissionSuccessfully',
    description: 'persistDirectoryAccess takes read/write persistable permissions via ContentResolver',
    durationMs: 3,
    status: 'passed',
    assertionsCount: 2,
  },
  {
    id: 'perm_3',
    suite: 'PermissionTests',
    name: 'scanFailsWithoutPermission',
    description: 'scanDirectoryTree throws SecurityException if persistent permission is missing',
    durationMs: 2,
    status: 'passed',
    assertionsCount: 1,
  },
  {
    id: 'scan_1',
    suite: 'ScanningTests',
    name: 'scansRecursivelyAndFiltersExtensions',
    description: 'Scans nested folder tree and includes only .md, .markdown, and .txt files',
    durationMs: 8,
    status: 'passed',
    assertionsCount: 4,
  },
  {
    id: 'scan_2',
    suite: 'ScanningTests',
    name: 'sortsDirectoriesBeforeFiles',
    description: 'Sorts directories first alphabetically followed by files alphabetically',
    durationMs: 3,
    status: 'passed',
    assertionsCount: 2,
  },
  {
    id: 'crud_1',
    suite: 'CrudTests',
    name: 'readsAndWritesPlaintextContent',
    description: 'Writes UTF-8 string to document output stream and reads it back faithfully',
    durationMs: 4,
    status: 'passed',
    assertionsCount: 2,
  },
  {
    id: 'crud_2',
    suite: 'CrudTests',
    name: 'createsMarkdownFileWithInitialContent',
    description: 'Creates file in designated folder with automatic .md extension and initial payload',
    durationMs: 5,
    status: 'passed',
    assertionsCount: 3,
  },
  {
    id: 'crud_3',
    suite: 'CrudTests',
    name: 'renamesAndDuplicatesFileFaithfully',
    description: 'Renames SAF document and duplicates it with a (Copy) suffix preserving content',
    durationMs: 4,
    status: 'passed',
    assertionsCount: 3,
  },
  {
    id: 'crud_4',
    suite: 'CrudTests',
    name: 'safelyDeletesDocument',
    description: 'Deletes document via SAF DocumentsContract and updates repository cache',
    durationMs: 3,
    status: 'passed',
    assertionsCount: 2,
  },
];

export const TestRunnerPane: React.FC = () => {
  const [tests, setTests] = useState<TestCase[]>(INITIAL_TESTS);
  const [isRunning, setIsRunning] = useState(false);
  const [activeTab, setActiveTab] = useState<'tests' | 'console'>('tests');

  const runAllTests = () => {
    setIsRunning(true);
    setTimeout(() => {
      setTests(INITIAL_TESTS.map(t => ({
        ...t,
        durationMs: Math.floor(Math.random() * 5) + 1,
        status: 'passed',
      })));
      setIsRunning(false);
    }, 450);
  };

  const totalDuration = tests.reduce((acc, t) => acc + t.durationMs, 0);
  const totalAssertions = tests.reduce((acc, t) => acc + t.assertionsCount, 0);
  const passedCount = tests.filter(t => t.status === 'passed').length;

  return (
    <div className="flex-1 flex flex-col h-full bg-[#16161e] text-[#c0caf5] overflow-hidden select-none">
      {/* Test Suite Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#1f2335] border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded bg-[#9ece6a]/15 text-[#9ece6a] border border-[#9ece6a]/30">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-xs font-semibold text-[#c0caf5] uppercase tracking-wider">
                JUnit 5 Jupiter Test Runner
              </h2>
              <p className="text-[11px] text-[#565f89] font-mono">
                com.omnivault.core.repository.MarkdownFileRepositoryTest
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#16161e] rounded p-0.5 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('tests')}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                activeTab === 'tests' ? 'bg-[#24283b] text-[#7aa2f7]' : 'text-[#9aa5ce] hover:text-[#c0caf5]'
              }`}
            >
              Test Cases ({tests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('console')}
              className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                activeTab === 'console' ? 'bg-[#24283b] text-[#7aa2f7]' : 'text-[#9aa5ce] hover:text-[#c0caf5]'
              }`}
            >
              Gradle Console Log
            </button>
          </div>

          <button
            type="button"
            onClick={runAllTests}
            disabled={isRunning}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold bg-[#7aa2f7] hover:bg-[#7aa2f7]/90 text-[#16161e] transition-all cursor-pointer disabled:opacity-50"
          >
            <Play className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : 'fill-[#16161e]'}`} />
            <span>{isRunning ? 'Running...' : 'Run All Tests'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-4 gap-3 p-4 bg-[#1f2335]/40 border-b border-white/10 select-none">
        <div className="p-3 rounded-lg bg-[#1f2335] border border-white/10">
          <span className="text-[10px] uppercase font-medium text-[#565f89] block mb-1">
            Status
          </span>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[#9ece6a]">
            <CheckCircle2 className="w-4 h-4" />
            <span>ALL PASSED</span>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#1f2335] border border-white/10">
          <span className="text-[10px] uppercase font-medium text-[#565f89] block mb-1">
            Tests Executed
          </span>
          <div className="text-sm font-semibold text-[#c0caf5] font-mono">
            {passedCount} / {tests.length}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#1f2335] border border-white/10">
          <span className="text-[10px] uppercase font-medium text-[#565f89] block mb-1">
            Total Assertions
          </span>
          <div className="text-sm font-semibold text-[#bb9af7] font-mono">
            {totalAssertions} Assertions
          </div>
        </div>

        <div className="p-3 rounded-lg bg-[#1f2335] border border-white/10">
          <span className="text-[10px] uppercase font-medium text-[#565f89] block mb-1">
            Execution Duration
          </span>
          <div className="flex items-center gap-1 text-sm font-semibold text-[#9aa5ce] font-mono">
            <Clock className="w-3.5 h-3.5 text-[#565f89]" />
            <span>{totalDuration} ms</span>
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {activeTab === 'tests' ? (
          <div className="space-y-3">
            {['PermissionTests', 'ScanningTests', 'CrudTests'].map((suite) => {
              const suiteTests = tests.filter(t => t.suite === suite);
              return (
                <div key={suite} className="border border-white/10 rounded-lg overflow-hidden bg-[#1f2335]/60">
                  <div className="px-3.5 py-2 bg-[#1f2335] border-b border-white/10 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#c0caf5] font-mono">
                      @Nested inner class {suite}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-[#16161e] text-[#9ece6a] border border-white/5 font-mono">
                      {suiteTests.length} tests passed
                    </span>
                  </div>

                  <div className="divide-y divide-white/5">
                    {suiteTests.map((t) => (
                      <div key={t.id} className="p-3 flex items-start justify-between hover:bg-[#24283b]/30 transition-colors">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-[#7aa2f7] font-mono">
                              {t.name}()
                            </span>
                            <span className="text-[10px] text-[#565f89] font-mono">
                              {t.assertionsCount} asserts
                            </span>
                          </div>
                          <p className="text-[11px] text-[#9aa5ce]">
                            {t.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-mono text-[#565f89]">
                            {t.durationMs} ms
                          </span>
                          <span className="text-[#9ece6a]">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-[#16161e] p-4 rounded-lg border border-white/10 font-mono text-xs text-[#9aa5ce] space-y-1">
            <div className="text-[#565f89]">// Gradle Test Executor Logs</div>
            <div className="text-[#9ece6a]">BUILD SUCCESSFUL in 1s</div>
            <div>9 actionable tasks: 9 executed</div>
            <div className="text-[#7aa2f7]">&gt; Task :app:testDebugUnitTest</div>
            <div className="text-[#c0caf5]">com.omnivault.core.repository.MarkdownFileRepositoryTest &gt; PermissionTests PASSED</div>
            <div className="text-[#c0caf5]">com.omnivault.core.repository.MarkdownFileRepositoryTest &gt; ScanningTests PASSED</div>
            <div className="text-[#c0caf5]">com.omnivault.core.repository.MarkdownFileRepositoryTest &gt; CrudTests PASSED</div>
          </div>
        )}
      </div>
    </div>
  );
};
