import CpuWorker from './workers/cpuWorker?worker';
import MemoryWorker from './workers/memoryWorker?worker';
import { Logger } from '../utils/Logger';

export type BenchmarkResult = {
  name: string;
  ms: number;
  ops: number;
  opsPerSec: number;
};

export type BenchmarkProgress = {
  currentTest: string;
  progress: number;
};

export class SentientEngine {
  private cpuWorker: Worker | null = null;
  private memoryWorker: Worker | null = null;
  public readonly hardwareConcurrency: number;
  public readonly deviceMemory: number;
  private aborted: boolean = false;
  
  constructor() {
    this.hardwareConcurrency = navigator.hardwareConcurrency || 4;
    // @ts-ignore
    this.deviceMemory = navigator.deviceMemory || 4;
    Logger.info('SentientEngine initialized', { cores: this.hardwareConcurrency, mem: this.deviceMemory });
  }
  
  private spawnWorkers() {
    this.cpuWorker = new CpuWorker();
    this.memoryWorker = new MemoryWorker();
    Logger.debug('Workers spawned successfully');
  }
  
  public async runAll(onProgress: (p: BenchmarkProgress) => void, onResult: (r: BenchmarkResult) => void) {
    this.aborted = false;
    this.spawnWorkers();
    const results: BenchmarkResult[] = [];
    
    try {
      // 1. CPU Test
      if (this.aborted) throw new Error('Benchmark aborted');
      Logger.info('Starting CPU & Crypto Math workload');
      onProgress({ currentTest: 'CPU & Crypto Math', progress: 0 });
      let res = await this.runWorkerTest(this.cpuWorker!, 'CPU & Crypto Math', 30_000_000);
      onResult(res);
      results.push(res);
      
      // 2. Memory Test
      if (this.aborted) throw new Error('Benchmark aborted');
      Logger.info('Starting Memory Allocation Stress workload');
      onProgress({ currentTest: 'Memory Allocation Stress', progress: 33 });
      const memOps = this.deviceMemory > 4 ? 3000 : 1000; 
      res = await this.runWorkerTest(this.memoryWorker!, 'Memory Allocation Stress', memOps);
      onResult(res);
      results.push(res);
      
      // 3. DOM / Rendering (Main Thread)
      if (this.aborted) throw new Error('Benchmark aborted');
      Logger.info('Starting DOM & Rendering Pipeline workload');
      onProgress({ currentTest: 'DOM & Rendering Pipeline', progress: 66 });
      res = await this.runMainThreadDOMTest('DOM & Rendering Pipeline', 30_000);
      onResult(res);
      results.push(res);
      
      onProgress({ currentTest: 'SYSTEM READY', progress: 100 });
      Logger.info('Benchmark suite completed successfully');
      return results;
    } catch (e: any) {
      Logger.error('Benchmark execution failed or aborted', { message: e.message });
      throw e;
    } finally {
      this.terminate();
    }
  }
  
  private runWorkerTest(worker: Worker, name: string, iterations: number): Promise<BenchmarkResult> {
    return new Promise((resolve, reject) => {
      // Timeout safeguard: 15 seconds max per test
      const timeoutId = setTimeout(() => {
        worker.terminate();
        reject(new Error(`Worker test timed out: ${name}`));
      }, 15000);

      const onMessage = (e: MessageEvent) => {
        if (e.data.error) {
           clearTimeout(timeoutId);
           worker.removeEventListener('message', onMessage);
           reject(new Error(`Worker Error: ${e.data.error}`));
           return;
        }

        if (e.data.type === 'WARMUP_DONE') {
           Logger.debug(`Warmup complete for ${name}`);
           worker.postMessage({ type: 'START', iterations });
        } else if (e.data.ms !== undefined) {
           clearTimeout(timeoutId);
           worker.removeEventListener('message', onMessage);
           const ms = e.data.ms;
           resolve({
             name,
             ms,
             ops: iterations,
             opsPerSec: Math.round(iterations / (ms / 1000))
           });
        }
      };
      
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', (err) => {
        clearTimeout(timeoutId);
        reject(new Error(`Worker fatal crash: ${err.message}`));
      });
      
      worker.postMessage({ type: 'WARMUP', iterations });
    });
  }
  
  private async runMainThreadDOMTest(name: string, iterations: number): Promise<BenchmarkResult> {
    await new Promise(r => setTimeout(r, 100)); // Yield
    
    try {
      const t0 = performance.now();
      const frag = document.createDocumentFragment();
      for (let i = 0; i < iterations; i++) {
         const d = document.createElement('div');
         d.className = 'benchmark-dummy';
         d.style.width = (i % 100) + 'px';
         frag.appendChild(d);
      }
      document.body.appendChild(frag);
      
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const t1 = performance.now();
      
      document.querySelectorAll('.benchmark-dummy').forEach(el => el.remove());
      
      const ms = t1 - t0;
      return {
        name,
        ms,
        ops: iterations,
        opsPerSec: Math.round(iterations / (ms / 1000))
      };
    } catch (e: any) {
      document.querySelectorAll('.benchmark-dummy').forEach(el => el.remove());
      throw new Error(`DOM Test failed: ${e.message}`);
    }
  }
  
  public abort() {
    this.aborted = true;
    this.terminate();
  }
  
  public terminate() {
    if (this.cpuWorker) {
      this.cpuWorker.terminate();
      this.cpuWorker = null;
    }
    if (this.memoryWorker) {
      this.memoryWorker.terminate();
      this.memoryWorker = null;
    }
    Logger.debug('Engine workers terminated safely');
  }
}
