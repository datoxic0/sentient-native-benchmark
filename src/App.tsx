import { useState, useEffect, useRef } from 'react';
import { SentientEngine } from './engine/SentientEngine';
import type { BenchmarkResult, BenchmarkProgress } from './engine/SentientEngine';
import { ReportGenerator } from './utils/ReportGenerator';
import { Logger, LogLevel } from './utils/Logger';
import type { LogEntry } from './utils/Logger';

function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<BenchmarkProgress | null>(null);
  const [results, setResults] = useState<BenchmarkResult[]>([]);
  const [score, setScore] = useState<number | null>(null);
  const [systemInfo, setSystemInfo] = useState({ cores: 0, memory: 0 });
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  const engineRef = useRef<SentientEngine | null>(null);
  const logEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Subscribe to logger
    const unsub = Logger.subscribe((entry) => {
      setLogs(prev => [...prev.slice(-99), entry]);
    });
    setLogs(Logger.getHistory());

    engineRef.current = new SentientEngine();
    setSystemInfo({
      cores: engineRef.current.hardwareConcurrency,
      memory: engineRef.current.deviceMemory
    });
    
    return () => {
      unsub();
      engineRef.current?.terminate();
    };
  }, []);

  useEffect(() => {
    // Auto-scroll logs
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const runBenchmark = async () => {
    if (!engineRef.current || isRunning) return;
    
    setIsRunning(true);
    setResults([]);
    setScore(null);
    Logger.info('Benchmark Execution Started');
    
    try {
      const finalResults = await engineRef.current.runAll(
        (p) => setProgress(p),
        (r) => setResults(prev => [...prev, r])
      );
      
      const avg = Math.round(finalResults.reduce((acc, curr) => acc + curr.opsPerSec, 0) / finalResults.length);
      setScore(avg);
      Logger.info('Benchmark Execution Completed', { aggregateScore: avg });
    } catch (e: any) {
      Logger.error('Benchmark Execution Failed', { error: e.message });
      setProgress({ currentTest: 'CRITICAL FAILURE', progress: 0 });
    } finally {
      setIsRunning(false);
    }
  };

  const getLogColor = (level: LogLevel) => {
    switch(level) {
      case LogLevel.DEBUG: return '#6b8e76';
      case LogLevel.INFO: return '#00ff66';
      case LogLevel.WARN: return '#ffb700';
      case LogLevel.ERROR: 
      case LogLevel.FATAL: return '#ff4444';
      default: return '#e0f2e9';
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
      <header style={{ marginBottom: '30px', borderBottom: '1px solid rgba(0,255,102,0.3)', paddingBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="display-font" style={{ fontSize: '2rem', textShadow: '0 0 15px rgba(0,255,102,0.5)' }}>
            SENTIENT BENCHMARK <span style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>v3.0.0 (MILITARY GRADE)</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '5px', fontSize: '0.9rem' }}>
            Adaptive Engine | Strict Typings | Fault-Tolerant
          </p>
        </div>
        
        {/* Export Controls */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-tactical" disabled={!score || isRunning} onClick={() => ReportGenerator.generateCSV(results, score!, systemInfo)}>CSV</button>
          <button className="btn-tactical" disabled={!score || isRunning} onClick={() => ReportGenerator.generateTXT(results, score!, systemInfo)}>TXT</button>
          <button className="btn-tactical" disabled={!score || isRunning} onClick={() => ReportGenerator.generateHTML(results, score!, systemInfo)}>HTML</button>
          <button className="btn-tactical" disabled={!score || isRunning} onClick={() => ReportGenerator.generatePDF(results, score!, systemInfo)}>PDF</button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '30px' }}>
        {/* Main Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          
          <div className="panel" style={{ minHeight: '350px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '1.2rem' }}>Telemetry Dashboard</h2>
              <button 
                className="btn-tactical" 
                onClick={runBenchmark}
                disabled={isRunning}
              >
                {isRunning ? 'EXECUTION IN PROGRESS...' : 'INITIATE DIAGNOSTIC'}
              </button>
            </div>

            {/* Progress Bar */}
            {progress && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: progress.currentTest === 'CRITICAL FAILURE' ? 'var(--accent-alert)' : 'var(--accent-warn)', fontWeight: 600 }}>
                    STATUS: {progress.currentTest}
                  </span>
                  <span style={{ color: 'var(--accent-tactical)' }}>{progress.progress}%</span>
                </div>
                <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ 
                    width: `${progress.progress}%`, 
                    height: '100%', 
                    background: progress.currentTest === 'CRITICAL FAILURE' ? 'var(--accent-alert)' : 'var(--accent-tactical)',
                    boxShadow: `0 0 10px ${progress.currentTest === 'CRITICAL FAILURE' ? 'var(--accent-alert)' : 'var(--accent-tactical)'}`,
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>
            )}

            {/* Results Grid */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {results.map((r, i) => (
                <div key={i} style={{ 
                  background: 'rgba(0,0,0,0.5)', 
                  padding: '12px 16px', 
                  borderLeft: '4px solid var(--accent-tactical)',
                  display: 'flex', 
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--text-primary)' }}>{r.name}</h3>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
                      Ops: {r.ops.toLocaleString()} | Duration: {r.ms.toFixed(2)}ms
                    </div>
                  </div>
                  <div className="metric-value" style={{ fontSize: '1.4rem' }}>
                    {r.opsPerSec.toLocaleString()} <span className="metric-label" style={{ fontSize: '0.7rem' }}>ops/s</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Military Logger Console */}
          <div className="panel" style={{ height: '300px', display: 'flex', flexDirection: 'column' }}>
             <h2 style={{ fontSize: '1rem', marginBottom: '10px', color: 'var(--text-muted)' }}>SYSTEM LOGS</h2>
             <div style={{ flex: 1, background: '#000', padding: '10px', borderRadius: '4px', overflowY: 'auto', fontFamily: 'monospace', fontSize: '0.85rem' }}>
                {logs.map((log, i) => (
                  <div key={i} style={{ marginBottom: '4px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '2px' }}>
                    <span style={{ color: '#555' }}>[{new Date(log.timestamp).toLocaleTimeString()}]</span>{' '}
                    <span style={{ color: getLogColor(log.level), fontWeight: 'bold' }}>[{Logger.getLevelName(log.level)}]</span>{' '}
                    <span style={{ color: '#ddd' }}>{log.message}</span>
                    {log.context && <span style={{ color: '#888', marginLeft: '10px' }}>{JSON.stringify(log.context)}</span>}
                  </div>
                ))}
                <div ref={logEndRef} />
             </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          <div>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '15px', color: 'var(--text-muted)' }}>SYSTEM CLASSIFICATION</h2>
            <div style={{ background: 'rgba(0,0,0,0.4)', padding: '20px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div className="metric-label" style={{ marginBottom: '10px' }}>Aggregate Score</div>
              <div className="metric-value" style={{ fontSize: '3rem' }}>
                {score ? score.toLocaleString() : '---'}
              </div>
            </div>
          </div>
          
          <div>
            <h2 style={{ fontSize: '1.2rem', marginBottom: '15px', color: 'var(--text-muted)' }}>INTELLIGENCE REPORT</h2>
            <ul style={{ listStyle: 'none', color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.8' }}>
              <li style={{ display: 'flex', gap: '10px' }}><span style={{color: 'var(--accent-tactical)'}}>■</span> Cores: {systemInfo.cores}</li>
              <li style={{ display: 'flex', gap: '10px' }}><span style={{color: 'var(--accent-tactical)'}}>■</span> Memory: {systemInfo.memory}GB+</li>
              <li style={{ display: 'flex', gap: '10px' }}><span style={{color: 'var(--accent-tactical)'}}>■</span> Type Safety: Strict (Zod)</li>
              <li style={{ display: 'flex', gap: '10px' }}><span style={{color: 'var(--accent-tactical)'}}>■</span> Fault Tolerance: High</li>
              <li style={{ display: 'flex', gap: '10px' }}><span style={{color: 'var(--accent-tactical)'}}>■</span> Telemetry: Active</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
