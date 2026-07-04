use rayon::prelude::*;
use sysinfo::System;
use serde::Serialize;
use sha2::{Sha256, Digest};
use std::time::Instant;
use std::fs::{File, self};
use std::io::{Write, Read};
use std::path::Path;
use std::net::TcpStream;
use rand::{RngCore, Rng};

#[derive(Serialize)]
struct SystemInfo {
    cores: usize,
    total_memory_gb: f64,
    os_version: String,
}

#[derive(Serialize)]
struct BenchmarkResult {
    name: String,
    duration_ms: f64,
    operations: u64,
    ops_per_sec: u64,
}

#[derive(Serialize)]
struct FinalReport {
    timestamp: String,
    system_info: SystemInfo,
    results: Vec<BenchmarkResult>,
    aggregate_score: u64,
}

fn main() {
    let mut sys = System::new_all();
    sys.refresh_all();
    
    let sys_info = SystemInfo {
        cores: sys.cpus().len(),
        total_memory_gb: (sys.total_memory() as f64) / 1024.0 / 1024.0 / 1024.0,
        os_version: System::long_os_version().unwrap_or_else(|| "Unknown".to_string()),
    };
    
    let mut results = Vec::new();
    
    // 1. CPU ALU Multi-threaded Matrix/Math
    results.push(run_cpu_alu_test(sys_info.cores));
    
    // 2. CPU FPU Compute (Floating Point Math)
    results.push(run_cpu_fpu_test(sys_info.cores));
    
    // 3. Cryptographic Hashing
    results.push(run_crypto_test(sys_info.cores));
    
    // 4. Memory Allocation & Bandwidth
    results.push(run_memory_test());
    
    // 5. Parallel Cache Sorting
    results.push(run_parallel_sort_test());
    
    // 6. Disk I/O (Sequential)
    results.push(run_disk_seq_test());
    
    // Parse Swarm Size from arguments
    let mut args = std::env::args();
    let _ = args.next(); // Skip binary name
    let swarm_size: u64 = args.next().and_then(|s| s.parse().ok()).unwrap_or(0);
    
    // 7. Disk I/O (Random IOPS File Swarm)
    if swarm_size > 0 {
        results.push(run_disk_iops_test(swarm_size));
    } else {
        println!("\n[*] Swarm Size is 0. Skipping Random IOPS File Swarm Module.");
    }
    
    // 8. TCP Network Latency
    results.push(run_network_test());
    
    // Compute Score
    let total_ops_per_sec: u64 = results.iter().map(|r| r.ops_per_sec).sum();
    let score = total_ops_per_sec / (results.len() as u64);
    
    let report = FinalReport {
        timestamp: format!("{:?}", std::time::SystemTime::now()),
        system_info: sys_info,
        results,
        aggregate_score: score,
    };
    
    // Export ALL formats unconditionally
    print_terminal(&report);
    export_json(&report);
    export_csv(&report);
    export_txt(&report);
    
    println!("\n[*] SENTIENT EXPORT: report.json, report.csv, and report.txt successfully generated.");
}

fn run_cpu_alu_test(cores: usize) -> BenchmarkResult {
    let iterations = 100_000_000_u64;
    let ops_per_thread = iterations / (cores as u64).max(1);
    
    let start = Instant::now();
    
    (0..cores).into_par_iter().for_each(|_| {
        let mut x: u64 = 0;
        for i in 0..ops_per_thread {
            x = x.wrapping_add(i);
            x ^= x << 1;
            std::hint::black_box(x);
        }
    });
    
    let duration = start.elapsed().as_secs_f64();
    BenchmarkResult {
        name: "CPU ALU (Multi-threaded)".to_string(),
        duration_ms: duration * 1000.0,
        operations: iterations,
        ops_per_sec: (iterations as f64 / duration) as u64,
    }
}

fn run_cpu_fpu_test(cores: usize) -> BenchmarkResult {
    let iterations = 50_000_000_u64;
    let ops_per_thread = iterations / (cores as u64).max(1);
    
    let start = Instant::now();
    
    (0..cores).into_par_iter().for_each(|_| {
        let mut x: f64 = 1.0;
        for i in 1..=ops_per_thread {
            x = (x * 1.0000001).sin() + (i as f64).cos();
            std::hint::black_box(x);
        }
    });
    
    let duration = start.elapsed().as_secs_f64();
    BenchmarkResult {
        name: "CPU FPU Math (Multi-threaded)".to_string(),
        duration_ms: duration * 1000.0,
        operations: iterations,
        ops_per_sec: (iterations as f64 / duration) as u64,
    }
}

fn run_crypto_test(cores: usize) -> BenchmarkResult {
    let iterations = 200_000_u64;
    let ops_per_thread = iterations / (cores as u64).max(1);
    
    let start = Instant::now();
    
    (0..cores).into_par_iter().for_each(|_| {
        for i in 0..ops_per_thread {
            let mut hasher = Sha256::new();
            hasher.update(i.to_be_bytes());
            let result = hasher.finalize();
            std::hint::black_box(result);
        }
    });
    
    let duration = start.elapsed().as_secs_f64();
    BenchmarkResult {
        name: "Crypto SHA-256 (Multi-threaded)".to_string(),
        duration_ms: duration * 1000.0,
        operations: iterations,
        ops_per_sec: (iterations as f64 / duration) as u64,
    }
}

fn run_memory_test() -> BenchmarkResult {
    let total_bytes = 1_024 * 1_024 * 1_024_u64; 
    let chunk_size = 1024 * 1024; 
    let iterations = total_bytes / chunk_size;
    
    let start = Instant::now();
    
    (0..iterations).into_par_iter().for_each(|_| {
        let mut buffer = vec![0u8; chunk_size as usize];
        for i in 0..buffer.len() {
            buffer[i] = (i % 255) as u8;
        }
        std::hint::black_box(buffer);
    });
    
    let duration = start.elapsed().as_secs_f64();
    BenchmarkResult {
        name: "Memory Bandwidth (1GB Allocation)".to_string(),
        duration_ms: duration * 1000.0,
        operations: total_bytes,
        ops_per_sec: (total_bytes as f64 / duration) as u64,
    }
}

fn run_parallel_sort_test() -> BenchmarkResult {
    let elements = 10_000_000_usize; // 10 million elements
    let mut data = vec![0u32; elements];
    rand::thread_rng().fill(&mut data[..]);
    
    let start = Instant::now();
    
    data.par_sort_unstable();
    std::hint::black_box(&data);
    
    let duration = start.elapsed().as_secs_f64();
    BenchmarkResult {
        name: "Parallel Cache Sort (10M Items)".to_string(),
        duration_ms: duration * 1000.0,
        operations: elements as u64,
        ops_per_sec: (elements as f64 / duration) as u64,
    }
}

fn run_disk_seq_test() -> BenchmarkResult {
    let file_path = Path::new("benchmark_temp.dat");
    let total_bytes = 500 * 1024 * 1024_u64; // 500 MB
    
    let mut buffer = vec![0u8; 1024 * 1024];
    rand::thread_rng().fill_bytes(&mut buffer);
    
    let start = Instant::now();
    
    if let Ok(mut file) = File::create(file_path) {
        for _ in 0..(total_bytes / (1024 * 1024)) {
            let _ = file.write_all(&buffer);
        }
        let _ = file.sync_all();
    }
    
    if let Ok(mut file) = File::open(file_path) {
        let mut read_buffer = vec![0u8; 1024 * 1024];
        while let Ok(bytes) = file.read(&mut read_buffer) {
            if bytes == 0 { break; }
            std::hint::black_box(&read_buffer);
        }
    }
    
    let duration = start.elapsed().as_secs_f64();
    let _ = std::fs::remove_file(file_path);
    
    BenchmarkResult {
        name: "Disk I/O (Sequential R/W 500MB)".to_string(),
        duration_ms: duration * 1000.0,
        operations: total_bytes * 2,
        ops_per_sec: ((total_bytes * 2) as f64 / duration) as u64,
    }
}

fn run_disk_iops_test(file_count: u64) -> BenchmarkResult {
    let dir_path = Path::new("bench_iops_swarm");
    let _ = fs::create_dir_all(dir_path);
    
    let chunk_size = 4096_usize; // 4KB per file
    
    let start = Instant::now();
    
    (0..file_count).into_par_iter().for_each(|i| {
        let file_path = dir_path.join(format!("swarm_{}.dat", i));
        let mut buffer = vec![0u8; chunk_size];
        
        // Write
        if let Ok(mut file) = File::create(&file_path) {
            let _ = file.write_all(&buffer);
            let _ = file.sync_all();
        }
        
        // Read
        if let Ok(mut file) = File::open(&file_path) {
            let _ = file.read_exact(&mut buffer);
            std::hint::black_box(&buffer);
        }
        
        // Delete
        let _ = fs::remove_file(&file_path);
    });
    
    let duration = start.elapsed().as_secs_f64();
    let _ = fs::remove_dir_all(dir_path);
    
    // Each file has a Write, Sync, Read, and Delete metadata operation (4 ops per file)
    let total_ops = file_count * 4;
    
    BenchmarkResult {
        name: "Disk I/O (Random 10k File Swarm)".to_string(),
        duration_ms: duration * 1000.0,
        operations: total_ops,
        ops_per_sec: (total_ops as f64 / duration) as u64,
    }
}

fn run_network_test() -> BenchmarkResult {
    let start = Instant::now();
    let endpoints = vec!["1.1.1.1:53", "8.8.8.8:53"];
    let mut successes = 0;
    
    for ip in &endpoints {
        if let Ok(stream) = TcpStream::connect_timeout(&ip.parse().unwrap(), std::time::Duration::from_secs(2)) {
            let _ = stream.set_nodelay(true);
            successes += 1;
        }
    }
    
    let duration = start.elapsed().as_secs_f64();
    
    // Generate a pseudo operations score representing connection speed.
    // 1 connection = 10,000,000 simulated payload operations factor for scoring consistency.
    let total_ops = (successes * 10_000_000) as u64; 
    let ops_per_sec = if duration > 0.0 { (total_ops as f64 / duration) as u64 } else { 0 };
    
    BenchmarkResult {
        name: format!("Network Latency (TCP Connect {}/2)", successes),
        duration_ms: duration * 1000.0,
        operations: total_ops,
        ops_per_sec,
    }
}

fn print_terminal(report: &FinalReport) {
    println!("============================================");
    println!(" NATIVE SYSTEM BENCHMARK (MILITARY GRADE)");
    println!("============================================");
    println!("OS: {}", report.system_info.os_version);
    println!("Cores: {}", report.system_info.cores);
    println!("Memory: {:.2} GB", report.system_info.total_memory_gb);
    println!("--------------------------------------------");
    
    for r in &report.results {
        println!("{:?}", r.name);
        println!("  Ops/Sec: {}", r.ops_per_sec);
        println!("  Duration: {:.2} ms", r.duration_ms);
        println!("  Total Ops: {}", r.operations);
        println!("");
    }
    println!("============================================");
    println!(" AGGREGATE SCORE: {}", report.aggregate_score);
    println!("============================================");
}

fn export_json(report: &FinalReport) {
    let json = serde_json::to_string_pretty(report).unwrap();
    let mut file = File::create("report.json").unwrap();
    file.write_all(json.as_bytes()).unwrap();
}

fn export_csv(report: &FinalReport) {
    let mut wtr = csv::Writer::from_path("report.csv").unwrap();
    wtr.write_record(&["Test Name", "Duration (ms)", "Operations", "Ops/Sec"]).unwrap();
    for r in &report.results {
        wtr.write_record(&[
            &r.name,
            &r.duration_ms.to_string(),
            &r.operations.to_string(),
            &r.ops_per_sec.to_string(),
        ]).unwrap();
    }
    wtr.flush().unwrap();
}

fn export_txt(report: &FinalReport) {
    let mut file = File::create("report.txt").unwrap();
    writeln!(file, "============================================").unwrap();
    writeln!(file, " NATIVE SYSTEM BENCHMARK (MILITARY GRADE)").unwrap();
    writeln!(file, "============================================").unwrap();
    writeln!(file, "OS: {}", report.system_info.os_version).unwrap();
    writeln!(file, "Cores: {}", report.system_info.cores).unwrap();
    writeln!(file, "Memory: {:.2} GB", report.system_info.total_memory_gb).unwrap();
    writeln!(file, "--------------------------------------------").unwrap();
    
    for r in &report.results {
        writeln!(file, "{}", r.name).unwrap();
        writeln!(file, "  Ops/Sec: {}", r.ops_per_sec).unwrap();
        writeln!(file, "  Duration: {:.2} ms", r.duration_ms).unwrap();
        writeln!(file, "  Total Ops: {}", r.operations).unwrap();
        writeln!(file, "").unwrap();
    }
    writeln!(file, "============================================").unwrap();
    writeln!(file, " AGGREGATE SCORE: {}", report.aggregate_score).unwrap();
    writeln!(file, "============================================").unwrap();
}
