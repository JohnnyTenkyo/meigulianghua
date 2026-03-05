import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface BacktestReportData {
  job: {
    name: string;
    strategy: string;
    startDate: string;
    endDate: string;
    marketCapFilter: string;
    initialCapital: number;
    positionSize: number;
    totalReturn: number | null;
    maxDrawdown: number | null;
    winRate: number | null;
    sharpeRatio: number | null;
    totalTrades: number | null;
    benchmarkReturn: number | null;
    stocksScanned: number | null;
  };
  trades: Array<{
    symbol: string;
    buyDate: string;
    buyPrice: number;
    buyScore: number | null;
    sellDate?: string | null;
    sellPrice?: number | null;
    quantity: number;
    investAmount: number;
    pnl?: number | null;
    pnlPercent?: number | null;
    holdingDays?: number | null;
    status: string;
  }>;
}

const STRATEGY_LABELS: Record<string, string> = {
  classic: '经典策略 (60/40)',
  aggressive: '激进策略 (50/30)',
  conservative: '保守策略 (70/50)',
  custom: '自定义策略',
};

const MARKET_CAP_LABELS: Record<string, string> = {
  all: '无限制',
  '1b': '10亿美元以上',
  '10b': '100亿美元以上',
  '100b': '1000亿美元以上',
  '500b': '5000亿美元以上',
};

function fmtPct(v: number | null | undefined) {
  if (v == null) return '-';
  const sign = v >= 0 ? '+' : '';
  return `${sign}${v.toFixed(2)}%`;
}

export function exportBacktestPDF(data: BacktestReportData) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = margin;

  // ===== 标题 =====
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 35, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('US Stock Backtest Report', margin, 15);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(data.job.name, margin, 23);
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - margin - 50, 23);
  y = 45;

  // ===== 回测配置 =====
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('Backtest Configuration', margin, y);
  y += 6;

  const configData = [
    ['Strategy', STRATEGY_LABELS[data.job.strategy] ?? data.job.strategy],
    ['Period', `${data.job.startDate} to ${data.job.endDate}`],
    ['Market Cap Filter', MARKET_CAP_LABELS[data.job.marketCapFilter] ?? data.job.marketCapFilter],
    ['Initial Capital', `$${data.job.initialCapital.toLocaleString()}`],
    ['Position Size', `${data.job.positionSize}%`],
    ['Stocks Scanned', String(data.job.stocksScanned ?? 0)],
  ];

  autoTable(doc, {
    startY: y,
    head: [],
    body: configData,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 50 },
      1: { cellWidth: 'auto' },
    },
    margin: { left: margin, right: margin },
  });

  y = (doc as any).lastAutoTable.finalY + 10;

  // ===== 绩效摘要 =====
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text('Performance Summary', margin, y);
  y += 6;

  const totalReturn = data.job.totalReturn ?? 0;
  const benchmarkReturn = data.job.benchmarkReturn ?? 0;
  const alpha = totalReturn - benchmarkReturn;

  const perfData = [
    ['Total Return', fmtPct(data.job.totalReturn), 'Benchmark (SPY)', fmtPct(data.job.benchmarkReturn)],
    ['Alpha vs SPY', fmtPct(alpha), 'Max Drawdown', `-${data.job.maxDrawdown?.toFixed(2) ?? '-'}%`],
    ['Win Rate', fmtPct(data.job.winRate), 'Sharpe Ratio', data.job.sharpeRatio?.toFixed(3) ?? '-'],
    ['Total Trades', String(data.job.totalTrades ?? 0), 'Stocks Scanned', String(data.job.stocksScanned ?? 0)],
  ];

  autoTable(doc, {
    startY: y,
    head: [],
    body: perfData,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 45 },
      1: { cellWidth: 35 },
      2: { fontStyle: 'bold', fillColor: [241, 245, 249], cellWidth: 45 },
      3: { cellWidth: 35 },
    },
    margin: { left: margin, right: margin },
    didParseCell: (hookData: any) => {
      if (hookData.column.index === 1 || hookData.column.index === 3) {
        const val = hookData.cell.raw as string;
        if (val && val.startsWith('+')) {
          hookData.cell.styles.textColor = [22, 163, 74];
        } else if (val && val.startsWith('-') && !val.includes('Max')) {
          hookData.cell.styles.textColor = [220, 38, 38];
        }
      }
    },
  });

  y = (doc as any).lastAutoTable.finalY + 10;

  // ===== 交易记录 =====
  if (data.trades.length > 0) {
    // 如果剩余空间不足，新建一页
    if (y > 200) {
      doc.addPage();
      y = margin;
    }

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(`Trade Records (${data.trades.length} trades)`, margin, y);
    y += 6;

    const tradeRows = data.trades.map(t => [
      t.symbol,
      t.buyDate,
      `$${t.buyPrice.toFixed(2)}`,
      t.buyScore?.toFixed(1) ?? '-',
      t.sellDate ?? 'Open',
      t.sellPrice ? `$${t.sellPrice.toFixed(2)}` : '-',
      t.holdingDays != null ? String(t.holdingDays) : '-',
      `$${t.investAmount.toFixed(0)}`,
      t.pnl != null ? (t.pnl >= 0 ? `+$${t.pnl.toFixed(2)}` : `-$${Math.abs(t.pnl).toFixed(2)}`) : '-',
      t.pnlPercent != null ? fmtPct(t.pnlPercent) : '-',
    ]);

    autoTable(doc, {
      startY: y,
      head: [['Symbol', 'Buy Date', 'Buy Price', 'Score', 'Sell Date', 'Sell Price', 'Days', 'Invested', 'P&L', 'Return%']],
      body: tradeRows,
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8, fontStyle: 'bold' },
      styles: { fontSize: 7.5, cellPadding: 2 },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 14 },
        1: { cellWidth: 18 },
        2: { cellWidth: 18 },
        3: { cellWidth: 12 },
        4: { cellWidth: 18 },
        5: { cellWidth: 18 },
        6: { cellWidth: 10 },
        7: { cellWidth: 18 },
        8: { cellWidth: 20 },
        9: { cellWidth: 16 },
      },
      margin: { left: margin, right: margin },
      didParseCell: (hookData: any) => {
        if (hookData.column.index === 8 || hookData.column.index === 9) {
          const val = hookData.cell.raw as string;
          if (val && val.startsWith('+')) {
            hookData.cell.styles.textColor = [22, 163, 74];
          } else if (val && val.startsWith('-')) {
            hookData.cell.styles.textColor = [220, 38, 38];
          }
        }
      },
    });
  }

  // ===== 页脚 =====
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${i} / ${totalPages} · US Stock Backtest System · Data: Yahoo Finance · For research purposes only`,
      margin,
      doc.internal.pageSize.getHeight() - 8
    );
  }

  doc.save(`BacktestReport_${data.job.name}_${new Date().toISOString().split('T')[0]}.pdf`);
}
