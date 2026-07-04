import { jsPDF } from 'jspdf';
import type { BenchmarkResult } from '../engine/SentientEngine';
import { Logger } from './Logger';

export class ReportGenerator {
  
  public static generateCSV(results: BenchmarkResult[], score: number, sysInfo: any) {
    try {
      const rows = [
        ['System Cores', 'System Memory (GB)', 'Aggregate Score'],
        [sysInfo.cores, sysInfo.memory, score],
        [],
        ['Test Name', 'Duration (ms)', 'Operations', 'Ops/Sec']
      ];
      
      results.forEach(r => {
        rows.push([r.name, r.ms.toFixed(2), r.ops.toString(), r.opsPerSec.toString()]);
      });
      
      const csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
      this.downloadFile(encodeURI(csvContent), 'benchmark_report.csv');
      Logger.info('CSV export completed successfully');
    } catch (e: any) {
      Logger.error('Failed to generate CSV', { error: e.message });
    }
  }

  public static generateTXT(results: BenchmarkResult[], score: number, sysInfo: any) {
    try {
      let content = `======================================\n`;
      content += `SENTIENT BENCHMARK REPORT (MILITARY GRADE)\n`;
      content += `======================================\n`;
      content += `Timestamp: ${new Date().toISOString()}\n`;
      content += `System Cores: ${sysInfo.cores}\n`;
      content += `System Memory: ${sysInfo.memory}GB+\n`;
      content += `Aggregate Score: ${score.toLocaleString()}\n\n`;
      content += `--- TEST RESULTS ---\n`;
      
      results.forEach(r => {
        content += `> ${r.name}\n`;
        content += `  Ops: ${r.ops.toLocaleString()} | Duration: ${r.ms.toFixed(2)}ms\n`;
        content += `  Performance: ${r.opsPerSec.toLocaleString()} ops/sec\n\n`;
      });
      
      const txtContent = "data:text/plain;charset=utf-8," + encodeURIComponent(content);
      this.downloadFile(txtContent, 'benchmark_report.txt');
      Logger.info('TXT export completed successfully');
    } catch (e: any) {
      Logger.error('Failed to generate TXT', { error: e.message });
    }
  }

  public static generateHTML(results: BenchmarkResult[], score: number, sysInfo: any) {
    try {
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Benchmark Report</title>
          <style>
            body { font-family: monospace; background: #050505; color: #00ff66; padding: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #00ff66; padding: 10px; text-align: left; }
            h1, h2 { color: #e0f2e9; }
          </style>
        </head>
        <body>
          <h1>Sentient Benchmark Report</h1>
          <p>Score: <strong>${score.toLocaleString()}</strong></p>
          <p>Cores: ${sysInfo.cores} | Memory: ${sysInfo.memory}GB</p>
          <table>
            <tr><th>Test</th><th>Duration (ms)</th><th>Ops/Sec</th></tr>
            ${results.map(r => `<tr><td>${r.name}</td><td>${r.ms.toFixed(2)}</td><td>${r.opsPerSec.toLocaleString()}</td></tr>`).join('')}
          </table>
        </body>
        </html>
      `;
      const htmlContent = "data:text/html;charset=utf-8," + encodeURIComponent(html);
      this.downloadFile(htmlContent, 'benchmark_report.html');
      Logger.info('HTML export completed successfully');
    } catch (e: any) {
      Logger.error('Failed to generate HTML', { error: e.message });
    }
  }

  public static generatePDF(results: BenchmarkResult[], score: number, sysInfo: any) {
    try {
      const doc = new jsPDF();
      
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text("Sentient Benchmark Report", 20, 20);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.text(`Timestamp: ${new Date().toISOString()}`, 20, 30);
      doc.text(`System Cores: ${sysInfo.cores}`, 20, 40);
      doc.text(`Device Memory: ${sysInfo.memory}GB+`, 20, 45);
      
      doc.setFontSize(16);
      doc.text(`Aggregate Score: ${score.toLocaleString()}`, 20, 60);
      
      let y = 80;
      doc.setFontSize(14);
      doc.text("Detailed Results:", 20, y);
      y += 10;
      
      doc.setFontSize(12);
      results.forEach(r => {
        doc.text(`${r.name}: ${r.opsPerSec.toLocaleString()} ops/s (${r.ms.toFixed(1)}ms)`, 20, y);
        y += 10;
      });
      
      doc.save("benchmark_report.pdf");
      Logger.info('PDF export completed successfully');
    } catch (e: any) {
      Logger.error('Failed to generate PDF', { error: e.message });
    }
  }

  private static downloadFile(dataUri: string, filename: string) {
    const link = document.createElement("a");
    link.setAttribute("href", dataUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
