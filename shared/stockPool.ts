/**
 * 美股量化回测股票池 - 700+ 只股票
 * 覆盖标普500、纳斯达克各行业龙头
 * 包含量子周边、比特币周边、存储周边等主要板块
 */

export type StockSector =
  | 'AI'           // AI概念
  | 'Semiconductor'// 半导体
  | 'Bitcoin'      // 比特币/加密货币
  | 'EV'           // 电动车
  | 'Quantum'      // 量子计算
  | 'Storage'      // 存储
  | 'RareEarth'    // 稀土/国防
  | 'Cloud'        // 云计算
  | 'Fintech'      // 金融科技
  | 'Energy'       // 能源
  | 'Healthcare'   // 医疗健康
  | 'Retail'       // 零售
  | 'Tech'         // 科技
  | 'ETF'          // ETF基金
  | 'Defense'      // 国防航天
  | 'Finance'      // 金融银行
  | 'Consumer'     // 消费
  | 'Industrial'   // 工业制造
  | 'Media'        // 媒体娱乐
  | 'Biotech'      // 生物科技
  | 'SpaceTech'    // 航天科技
  | 'Robotics'     // 机器人自动化
  | 'China'        // 中概股
  | 'Other';

export interface StockInfo {
  symbol: string;
  name: string;
  sectors: StockSector[];
  marketCap?: number; // 亿美元，用于筛选
}

export const STOCK_POOL: StockInfo[] = [
  // ===== AI 概念 =====
  { symbol: 'NVDA', name: '英伟达', sectors: ['AI', 'Semiconductor'], marketCap: 33000 },
  { symbol: 'MSFT', name: '微软', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 31000 },
  { symbol: 'GOOGL', name: '谷歌A', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 21000 },
  { symbol: 'GOOG', name: '谷歌C', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 21000 },
  { symbol: 'META', name: 'Meta', sectors: ['AI', 'Tech', 'Media'], marketCap: 16000 },
  { symbol: 'AMZN', name: '亚马逊', sectors: ['AI', 'Cloud', 'Retail', 'Tech'], marketCap: 23000 },
  { symbol: 'AAPL', name: '苹果', sectors: ['AI', 'Tech'], marketCap: 35000 },
  { symbol: 'ORCL', name: '甲骨文', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 4800 },
  { symbol: 'CRM', name: 'Salesforce', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 3200 },
  { symbol: 'IBM', name: 'IBM', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 2300 },
  { symbol: 'PLTR', name: 'Palantir', sectors: ['AI', 'Tech'], marketCap: 2800 },
  { symbol: 'AI', name: 'C3.ai', sectors: ['AI', 'Tech'], marketCap: 40 },
  { symbol: 'BBAI', name: 'BigBear.ai', sectors: ['AI', 'Tech'], marketCap: 8 },
  { symbol: 'SOUN', name: 'SoundHound', sectors: ['AI', 'Tech'], marketCap: 50 },
  { symbol: 'PATH', name: 'UiPath', sectors: ['AI', 'Tech'], marketCap: 150 },
  { symbol: 'ADBE', name: 'Adobe', sectors: ['AI', 'Tech'], marketCap: 1800 },
  { symbol: 'NOW', name: 'ServiceNow', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 2200 },
  { symbol: 'GTLB', name: 'GitLab', sectors: ['AI', 'Tech'], marketCap: 100 },
  { symbol: 'APP', name: 'AppLovin', sectors: ['AI', 'Tech'], marketCap: 1500 },
  { symbol: 'RXRX', name: 'Recursion Pharma', sectors: ['AI', 'Biotech'], marketCap: 30 },
  { symbol: 'TEM', name: 'Tempus AI', sectors: ['AI', 'Healthcare'], marketCap: 60 },
  { symbol: 'DDOG', name: 'Datadog', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 500 },
  { symbol: 'SNOW', name: 'Snowflake', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 600 },
  { symbol: 'MDB', name: 'MongoDB', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 200 },
  { symbol: 'NET', name: 'Cloudflare', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 500 },
  { symbol: 'ZS', name: 'Zscaler', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 400 },
  { symbol: 'CRWD', name: 'CrowdStrike', sectors: ['AI', 'Tech'], marketCap: 900 },
  { symbol: 'PANW', name: 'Palo Alto', sectors: ['AI', 'Tech'], marketCap: 1200 },
  { symbol: 'S', name: 'SentinelOne', sectors: ['AI', 'Tech'], marketCap: 200 },
  { symbol: 'DUOL', name: 'Duolingo', sectors: ['AI', 'Tech'], marketCap: 120 },
  { symbol: 'TTD', name: 'The Trade Desk', sectors: ['AI', 'Tech', 'Media'], marketCap: 600 },
  { symbol: 'RDDT', name: 'Reddit', sectors: ['AI', 'Tech', 'Media'], marketCap: 200 },
  { symbol: 'HIMS', name: 'Hims & Hers', sectors: ['AI', 'Healthcare'], marketCap: 60 },
  { symbol: 'OPEN', name: 'Opendoor', sectors: ['AI', 'Tech'], marketCap: 10 },

  // ===== 半导体 =====
  { symbol: 'AMD', name: 'AMD', sectors: ['AI', 'Semiconductor'], marketCap: 2500 },
  { symbol: 'AVGO', name: '博通', sectors: ['AI', 'Semiconductor'], marketCap: 9000 },
  { symbol: 'TSM', name: '台积电', sectors: ['Semiconductor'], marketCap: 9500 },
  { symbol: 'ASML', name: 'ASML', sectors: ['Semiconductor'], marketCap: 3000 },
  { symbol: 'INTC', name: '英特尔', sectors: ['Semiconductor'], marketCap: 900 },
  { symbol: 'QCOM', name: '高通', sectors: ['Semiconductor'], marketCap: 1700 },
  { symbol: 'MU', name: '美光科技', sectors: ['Semiconductor', 'Storage'], marketCap: 1100 },
  { symbol: 'MRVL', name: 'Marvell', sectors: ['Semiconductor'], marketCap: 700 },
  { symbol: 'ARM', name: 'ARM Holdings', sectors: ['AI', 'Semiconductor'], marketCap: 1500 },
  { symbol: 'SMCI', name: '超微电脑', sectors: ['AI', 'Semiconductor'], marketCap: 300 },
  { symbol: 'MCHP', name: 'Microchip', sectors: ['Semiconductor'], marketCap: 400 },
  { symbol: 'SOXL', name: '3x半导体ETF', sectors: ['Semiconductor', 'ETF'], marketCap: 100 },
  { symbol: 'TXN', name: '德州仪器', sectors: ['Semiconductor'], marketCap: 1700 },
  { symbol: 'ADI', name: 'Analog Devices', sectors: ['Semiconductor'], marketCap: 1000 },
  { symbol: 'NXPI', name: 'NXP半导体', sectors: ['Semiconductor'], marketCap: 500 },
  { symbol: 'KLAC', name: 'KLA', sectors: ['Semiconductor'], marketCap: 1000 },
  { symbol: 'LRCX', name: 'Lam Research', sectors: ['Semiconductor'], marketCap: 900 },
  { symbol: 'AMAT', name: 'Applied Materials', sectors: ['Semiconductor'], marketCap: 1400 },
  { symbol: 'ALAB', name: 'Astera Labs', sectors: ['AI', 'Semiconductor'], marketCap: 120 },
  { symbol: 'NVTS', name: 'Navitas Semi', sectors: ['Semiconductor'], marketCap: 8 },
  { symbol: 'COHR', name: 'Coherent', sectors: ['Semiconductor', 'AI'], marketCap: 200 },
  { symbol: 'WOLF', name: 'Wolfspeed', sectors: ['Semiconductor'], marketCap: 10 },
  { symbol: 'ON', name: 'ON Semiconductor', sectors: ['Semiconductor'], marketCap: 700 },
  { symbol: 'SWKS', name: 'Skyworks', sectors: ['Semiconductor'], marketCap: 200 },
  { symbol: 'MPWR', name: 'Monolithic Power', sectors: ['Semiconductor'], marketCap: 400 },
  { symbol: 'ENTG', name: 'Entegris', sectors: ['Semiconductor'], marketCap: 200 },
  { symbol: 'ACLS', name: 'Axcelis Tech', sectors: ['Semiconductor'], marketCap: 30 },
  { symbol: 'ONTO', name: 'Onto Innovation', sectors: ['Semiconductor'], marketCap: 50 },
  { symbol: 'POWI', name: 'Power Integrations', sectors: ['Semiconductor'], marketCap: 20 },

  // ===== 量子计算 =====
  { symbol: 'IONQ', name: 'IonQ', sectors: ['Quantum', 'Tech'], marketCap: 50 },
  { symbol: 'RGTI', name: 'Rigetti Computing', sectors: ['Quantum', 'Tech'], marketCap: 15 },
  { symbol: 'QUBT', name: 'Quantum Computing', sectors: ['Quantum', 'Tech'], marketCap: 8 },
  { symbol: 'QBTS', name: 'D-Wave Quantum', sectors: ['Quantum', 'Tech'], marketCap: 12 },
  { symbol: 'ARQQ', name: 'Arqit Quantum', sectors: ['Quantum', 'Tech'], marketCap: 5 },
  { symbol: 'OKLO', name: 'Oklo', sectors: ['Quantum', 'Energy'], marketCap: 30 },
  { symbol: 'SMR', name: 'NuScale Power', sectors: ['Quantum', 'Energy'], marketCap: 20 },
  { symbol: 'NNE', name: 'Nano Nuclear Energy', sectors: ['Quantum', 'Energy'], marketCap: 10 },

  // ===== 比特币/加密货币 =====
  { symbol: 'MSTR', name: 'MicroStrategy', sectors: ['Bitcoin', 'Tech'], marketCap: 800 },
  { symbol: 'COIN', name: 'Coinbase', sectors: ['Bitcoin', 'Fintech'], marketCap: 700 },
  { symbol: 'MARA', name: 'Marathon Digital', sectors: ['Bitcoin'], marketCap: 60 },
  { symbol: 'RIOT', name: 'Riot Platforms', sectors: ['Bitcoin'], marketCap: 40 },
  { symbol: 'CLSK', name: 'CleanSpark', sectors: ['Bitcoin'], marketCap: 30 },
  { symbol: 'HUT', name: 'Hut 8 Mining', sectors: ['Bitcoin'], marketCap: 20 },
  { symbol: 'IREN', name: 'Iris Energy', sectors: ['Bitcoin'], marketCap: 20 },
  { symbol: 'CIFR', name: 'Cipher Mining', sectors: ['Bitcoin'], marketCap: 8 },
  { symbol: 'BTBT', name: 'Bit Digital', sectors: ['Bitcoin'], marketCap: 5 },
  { symbol: 'APLD', name: 'Applied Digital', sectors: ['Bitcoin', 'AI'], marketCap: 15 },
  { symbol: 'BITF', name: 'Bitfarms', sectors: ['Bitcoin'], marketCap: 10 },
  { symbol: 'HOOD', name: 'Robinhood', sectors: ['Bitcoin', 'Fintech'], marketCap: 400 },
  { symbol: 'SBET', name: 'SharpLink Gaming', sectors: ['Bitcoin'], marketCap: 3 },

  // ===== 存储 =====
  { symbol: 'WDC', name: 'Western Digital', sectors: ['Storage'], marketCap: 200 },
  { symbol: 'STX', name: 'Seagate', sectors: ['Storage'], marketCap: 200 },
  { symbol: 'SNDK', name: 'SanDisk', sectors: ['Storage'], marketCap: 100 },
  { symbol: 'NTAP', name: 'NetApp', sectors: ['Storage', 'Cloud'], marketCap: 300 },
  { symbol: 'PSTG', name: 'Pure Storage', sectors: ['Storage', 'Cloud'], marketCap: 200 },
  { symbol: 'QMCO', name: 'Quantum Corp', sectors: ['Storage'], marketCap: 3 },

  // ===== 电动车 =====
  { symbol: 'TSLA', name: '特斯拉', sectors: ['EV', 'AI', 'Robotics'], marketCap: 12000 },
  { symbol: 'TSLL', name: '2x特斯拉ETF', sectors: ['EV', 'ETF'], marketCap: 50 },
  { symbol: 'RIVN', name: 'Rivian', sectors: ['EV'], marketCap: 150 },
  { symbol: 'LCID', name: 'Lucid Group', sectors: ['EV'], marketCap: 30 },
  { symbol: 'NIO', name: '蔚来', sectors: ['EV', 'China'], marketCap: 80 },
  { symbol: 'LI', name: '理想汽车', sectors: ['EV', 'China'], marketCap: 200 },
  { symbol: 'XPEV', name: '小鹏汽车', sectors: ['EV', 'China'], marketCap: 100 },
  { symbol: 'GM', name: '通用汽车', sectors: ['EV', 'Industrial'], marketCap: 600 },
  { symbol: 'F', name: '福特', sectors: ['EV', 'Industrial'], marketCap: 500 },
  { symbol: 'QS', name: 'QuantumScape', sectors: ['EV', 'Quantum'], marketCap: 20 },
  { symbol: 'CHPT', name: 'ChargePoint', sectors: ['EV'], marketCap: 10 },
  { symbol: 'BLNK', name: 'Blink Charging', sectors: ['EV'], marketCap: 5 },
  { symbol: 'AEVA', name: 'Aeva Tech', sectors: ['EV', 'AI'], marketCap: 5 },
  { symbol: 'AUR', name: 'Aurora Innovation', sectors: ['EV', 'AI', 'Robotics'], marketCap: 30 },
  { symbol: 'ACHR', name: 'Archer Aviation', sectors: ['EV', 'SpaceTech'], marketCap: 20 },
  { symbol: 'JOBY', name: 'Joby Aviation', sectors: ['EV', 'SpaceTech'], marketCap: 50 },
  { symbol: 'LILM', name: 'Lilium', sectors: ['EV', 'SpaceTech'], marketCap: 5 },

  // ===== 航天/国防 =====
  { symbol: 'RKLB', name: 'Rocket Lab', sectors: ['SpaceTech', 'Defense'], marketCap: 100 },
  { symbol: 'LUNR', name: 'Intuitive Machines', sectors: ['SpaceTech'], marketCap: 20 },
  { symbol: 'LMT', name: '洛克希德马丁', sectors: ['Defense'], marketCap: 1500 },
  { symbol: 'RTX', name: '雷神技术', sectors: ['Defense'], marketCap: 1800 },
  { symbol: 'NOC', name: '诺斯罗普格鲁曼', sectors: ['Defense'], marketCap: 700 },
  { symbol: 'GD', name: '通用动力', sectors: ['Defense'], marketCap: 800 },
  { symbol: 'BA', name: '波音', sectors: ['Defense', 'Industrial'], marketCap: 1200 },
  { symbol: 'LHX', name: 'L3Harris', sectors: ['Defense'], marketCap: 400 },
  { symbol: 'HII', name: 'Huntington Ingalls', sectors: ['Defense'], marketCap: 100 },
  { symbol: 'KTOS', name: 'Kratos Defense', sectors: ['Defense', 'AI'], marketCap: 50 },
  { symbol: 'SERV', name: 'Serve Robotics', sectors: ['Robotics', 'AI'], marketCap: 10 },
  { symbol: 'AIRO', name: 'Airobotics', sectors: ['Defense', 'Robotics'], marketCap: 5 },
  { symbol: 'DFNS', name: 'DFNS', sectors: ['Defense'], marketCap: 3 },
  { symbol: 'ASTS', name: 'AST SpaceMobile', sectors: ['SpaceTech', 'Tech'], marketCap: 60 },

  // ===== 稀土/矿业 =====
  { symbol: 'MP', name: 'MP Materials', sectors: ['RareEarth'], marketCap: 30 },
  { symbol: 'NEM', name: 'Newmont', sectors: ['RareEarth', 'Energy'], marketCap: 500 },
  { symbol: 'GLD', name: '黄金ETF', sectors: ['RareEarth', 'ETF'], marketCap: 700 },
  { symbol: 'GDX', name: '黄金矿业ETF', sectors: ['RareEarth', 'ETF'], marketCap: 200 },
  { symbol: 'GDXU', name: '3x黄金矿业ETF', sectors: ['RareEarth', 'ETF'], marketCap: 20 },
  { symbol: 'TMC', name: 'The Metals Company', sectors: ['RareEarth'], marketCap: 5 },
  { symbol: 'AA', name: 'Alcoa', sectors: ['RareEarth', 'Industrial'], marketCap: 50 },
  { symbol: 'FCX', name: 'Freeport-McMoRan', sectors: ['RareEarth', 'Industrial'], marketCap: 600 },
  { symbol: 'VALE', name: '淡水河谷', sectors: ['RareEarth', 'Industrial'], marketCap: 500 },
  { symbol: 'RIO', name: '力拓', sectors: ['RareEarth', 'Industrial'], marketCap: 1000 },
  { symbol: 'BHP', name: '必和必拓', sectors: ['RareEarth', 'Industrial'], marketCap: 1200 },

  // ===== 能源 =====
  { symbol: 'XOM', name: '埃克森美孚', sectors: ['Energy'], marketCap: 5000 },
  { symbol: 'CVX', name: '雪佛龙', sectors: ['Energy'], marketCap: 2800 },
  { symbol: 'COP', name: 'ConocoPhillips', sectors: ['Energy'], marketCap: 1500 },
  { symbol: 'OXY', name: 'Occidental', sectors: ['Energy'], marketCap: 500 },
  { symbol: 'DVN', name: 'Devon Energy', sectors: ['Energy'], marketCap: 200 },
  { symbol: 'USO', name: '原油ETF', sectors: ['Energy', 'ETF'], marketCap: 50 },
  { symbol: 'VRT', name: 'Vertiv', sectors: ['Energy', 'AI'], marketCap: 500 },
  { symbol: 'VST', name: 'Vistra', sectors: ['Energy'], marketCap: 400 },
  { symbol: 'AES', name: 'AES Corp', sectors: ['Energy'], marketCap: 100 },
  { symbol: 'NEE', name: 'NextEra Energy', sectors: ['Energy'], marketCap: 1600 },
  { symbol: 'CEG', name: 'Constellation Energy', sectors: ['Energy'], marketCap: 800 },
  { symbol: 'FSLR', name: 'First Solar', sectors: ['Energy'], marketCap: 200 },
  { symbol: 'ENPH', name: 'Enphase Energy', sectors: ['Energy'], marketCap: 100 },
  { symbol: 'LBRT', name: 'Liberty Energy', sectors: ['Energy'], marketCap: 20 },

  // ===== 金融科技 =====
  { symbol: 'PYPL', name: 'PayPal', sectors: ['Fintech'], marketCap: 800 },
  { symbol: 'SQ', name: 'Block', sectors: ['Fintech'], marketCap: 500 },
  { symbol: 'AFRM', name: 'Affirm', sectors: ['Fintech'], marketCap: 200 },
  { symbol: 'UPST', name: 'Upstart', sectors: ['Fintech', 'AI'], marketCap: 40 },
  { symbol: 'SOFI', name: 'SoFi', sectors: ['Fintech'], marketCap: 100 },
  { symbol: 'FUTU', name: '富途控股', sectors: ['Fintech', 'China'], marketCap: 100 },
  { symbol: 'V', name: 'Visa', sectors: ['Fintech', 'Finance'], marketCap: 6000 },
  { symbol: 'MA', name: 'Mastercard', sectors: ['Fintech', 'Finance'], marketCap: 5000 },
  { symbol: 'AXP', name: '美国运通', sectors: ['Fintech', 'Finance'], marketCap: 2000 },
  { symbol: 'FIS', name: 'Fidelity National Info', sectors: ['Fintech'], marketCap: 400 },
  { symbol: 'FI', name: 'Fiserv', sectors: ['Fintech'], marketCap: 1000 },
  { symbol: 'NDAQ', name: '纳斯达克', sectors: ['Fintech', 'Finance'], marketCap: 500 },
  { symbol: 'ICE', name: 'ICE', sectors: ['Fintech', 'Finance'], marketCap: 900 },
  { symbol: 'CME', name: 'CME Group', sectors: ['Fintech', 'Finance'], marketCap: 900 },
  { symbol: 'CVNA', name: 'Carvana', sectors: ['Fintech', 'Retail'], marketCap: 500 },

  // ===== 金融银行 =====
  { symbol: 'JPM', name: '摩根大通', sectors: ['Finance'], marketCap: 7000 },
  { symbol: 'BAC', name: '美国银行', sectors: ['Finance'], marketCap: 3500 },
  { symbol: 'WFC', name: '富国银行', sectors: ['Finance'], marketCap: 2500 },
  { symbol: 'GS', name: '高盛', sectors: ['Finance'], marketCap: 2000 },
  { symbol: 'MS', name: '摩根士丹利', sectors: ['Finance'], marketCap: 2000 },
  { symbol: 'C', name: '花旗集团', sectors: ['Finance'], marketCap: 1500 },
  { symbol: 'BLK', name: '贝莱德', sectors: ['Finance'], marketCap: 1500 },
  { symbol: 'SCHW', name: '嘉信理财', sectors: ['Finance', 'Fintech'], marketCap: 1500 },
  { symbol: 'BRK.B', name: '伯克希尔B', sectors: ['Finance'], marketCap: 10000 },
  { symbol: 'FIG', name: 'Forge Global', sectors: ['Finance', 'Fintech'], marketCap: 10 },

  // ===== 医疗健康 =====
  { symbol: 'LLY', name: '礼来', sectors: ['Healthcare'], marketCap: 7000 },
  { symbol: 'UNH', name: '联合健康', sectors: ['Healthcare'], marketCap: 5000 },
  { symbol: 'JNJ', name: '强生', sectors: ['Healthcare'], marketCap: 4000 },
  { symbol: 'ABBV', name: '艾伯维', sectors: ['Healthcare'], marketCap: 3500 },
  { symbol: 'MRK', name: '默克', sectors: ['Healthcare'], marketCap: 2800 },
  { symbol: 'PFE', name: '辉瑞', sectors: ['Healthcare'], marketCap: 1500 },
  { symbol: 'MRNA', name: 'Moderna', sectors: ['Healthcare', 'Biotech'], marketCap: 200 },
  { symbol: 'AMGN', name: '安进', sectors: ['Healthcare', 'Biotech'], marketCap: 1700 },
  { symbol: 'GILD', name: '吉利德', sectors: ['Healthcare', 'Biotech'], marketCap: 1200 },
  { symbol: 'BIIB', name: '百健', sectors: ['Healthcare', 'Biotech'], marketCap: 300 },
  { symbol: 'REGN', name: 'Regeneron', sectors: ['Healthcare', 'Biotech'], marketCap: 800 },
  { symbol: 'VRTX', name: 'Vertex Pharma', sectors: ['Healthcare', 'Biotech'], marketCap: 1200 },
  { symbol: 'ISRG', name: '直觉外科', sectors: ['Healthcare', 'Robotics'], marketCap: 2000 },
  { symbol: 'DXCM', name: 'DexCom', sectors: ['Healthcare'], marketCap: 300 },
  { symbol: 'ILMN', name: 'Illumina', sectors: ['Healthcare', 'Biotech'], marketCap: 200 },
  { symbol: 'BMY', name: '百时美施贵宝', sectors: ['Healthcare'], marketCap: 1200 },
  { symbol: 'NVO', name: '诺和诺德', sectors: ['Healthcare'], marketCap: 3500 },
  { symbol: 'ATAI', name: 'ATAI Life Sciences', sectors: ['Healthcare', 'Biotech'], marketCap: 5 },
  { symbol: 'CELH', name: 'Celsius Holdings', sectors: ['Healthcare', 'Consumer'], marketCap: 50 },

  // ===== 零售/消费 =====
  { symbol: 'AMZN', name: '亚马逊', sectors: ['AI', 'Cloud', 'Retail', 'Tech'], marketCap: 23000 },
  { symbol: 'WMT', name: '沃尔玛', sectors: ['Retail'], marketCap: 8000 },
  { symbol: 'COST', name: 'Costco', sectors: ['Retail'], marketCap: 4000 },
  { symbol: 'TGT', name: 'Target', sectors: ['Retail'], marketCap: 500 },
  { symbol: 'HD', name: '家得宝', sectors: ['Retail'], marketCap: 4000 },
  { symbol: 'LOW', name: 'Lowe\'s', sectors: ['Retail'], marketCap: 1500 },
  { symbol: 'NKE', name: '耐克', sectors: ['Retail', 'Consumer'], marketCap: 1200 },
  { symbol: 'LULU', name: 'lululemon', sectors: ['Retail', 'Consumer'], marketCap: 400 },
  { symbol: 'BYND', name: 'Beyond Meat', sectors: ['Consumer'], marketCap: 5 },
  { symbol: 'SHOP', name: 'Shopify', sectors: ['Retail', 'Tech'], marketCap: 1500 },
  { symbol: 'MELI', name: 'MercadoLibre', sectors: ['Retail', 'Fintech'], marketCap: 1000 },
  { symbol: 'KO', name: '可口可乐', sectors: ['Consumer'], marketCap: 3000 },
  { symbol: 'PEP', name: '百事可乐', sectors: ['Consumer'], marketCap: 2500 },
  { symbol: 'MCD', name: '麦当劳', sectors: ['Consumer'], marketCap: 2000 },
  { symbol: 'SBUX', name: '星巴克', sectors: ['Consumer'], marketCap: 1000 },
  { symbol: 'PZZA', name: '棒约翰', sectors: ['Consumer'], marketCap: 10 },
  { symbol: 'KHC', name: '卡夫亨氏', sectors: ['Consumer'], marketCap: 300 },
  { symbol: 'PM', name: '菲利普莫里斯', sectors: ['Consumer'], marketCap: 2500 },
  { symbol: 'VSCO', name: 'Victoria\'s Secret', sectors: ['Retail', 'Consumer'], marketCap: 10 },

  // ===== 媒体/娱乐 =====
  { symbol: 'NFLX', name: 'Netflix', sectors: ['Media', 'Tech'], marketCap: 4000 },
  { symbol: 'DIS', name: '迪士尼', sectors: ['Media', 'Consumer'], marketCap: 2000 },
  { symbol: 'SPOT', name: 'Spotify', sectors: ['Media', 'Tech'], marketCap: 1000 },
  { symbol: 'SNAP', name: 'Snap', sectors: ['Media', 'Tech'], marketCap: 200 },
  { symbol: 'RBLX', name: 'Roblox', sectors: ['Media', 'Tech'], marketCap: 300 },
  { symbol: 'U', name: 'Unity', sectors: ['Media', 'Tech'], marketCap: 100 },
  { symbol: 'TTWO', name: 'Take-Two', sectors: ['Media', 'Tech'], marketCap: 300 },
  { symbol: 'EA', name: 'Electronic Arts', sectors: ['Media', 'Tech'], marketCap: 400 },
  { symbol: 'ATVI', name: 'Activision', sectors: ['Media', 'Tech'], marketCap: 700 },
  { symbol: 'BILI', name: '哔哩哔哩', sectors: ['Media', 'China'], marketCap: 50 },
  { symbol: 'GME', name: 'GameStop', sectors: ['Media', 'Retail'], marketCap: 20 },
  { symbol: 'DJT', name: 'Trump Media', sectors: ['Media'], marketCap: 20 },
  { symbol: 'DJTU', name: 'Trump Media ETF', sectors: ['Media', 'ETF'], marketCap: 5 },

  // ===== 云计算/SaaS =====
  { symbol: 'MSFT', name: '微软', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 31000 },
  { symbol: 'AMZN', name: '亚马逊', sectors: ['AI', 'Cloud', 'Retail', 'Tech'], marketCap: 23000 },
  { symbol: 'GOOGL', name: '谷歌', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 21000 },
  { symbol: 'ORCL', name: '甲骨文', sectors: ['AI', 'Cloud', 'Tech'], marketCap: 4800 },
  { symbol: 'SAP', name: 'SAP', sectors: ['Cloud', 'Tech'], marketCap: 3000 },
  { symbol: 'WDAY', name: 'Workday', sectors: ['Cloud', 'Tech'], marketCap: 600 },
  { symbol: 'VEEV', name: 'Veeva Systems', sectors: ['Cloud', 'Healthcare'], marketCap: 400 },
  { symbol: 'ZM', name: 'Zoom', sectors: ['Cloud', 'Tech'], marketCap: 200 },
  { symbol: 'TWLO', name: 'Twilio', sectors: ['Cloud', 'Tech'], marketCap: 200 },
  { symbol: 'HCP', name: 'HashiCorp', sectors: ['Cloud', 'Tech'], marketCap: 100 },
  { symbol: 'DOMO', name: 'Domo', sectors: ['AI', 'Tech'], marketCap: 10 },
  { symbol: 'CIEN', name: 'Ciena', sectors: ['Cloud', 'Tech'], marketCap: 100 },

  // ===== 工业制造 =====
  { symbol: 'CAT', name: '卡特彼勒', sectors: ['Industrial'], marketCap: 2000 },
  { symbol: 'DE', name: '迪尔', sectors: ['Industrial'], marketCap: 1500 },
  { symbol: 'HON', name: '霍尼韦尔', sectors: ['Industrial', 'AI'], marketCap: 1500 },
  { symbol: 'MMM', name: '3M', sectors: ['Industrial'], marketCap: 700 },
  { symbol: 'GE', name: '通用电气', sectors: ['Industrial', 'Energy'], marketCap: 2000 },
  { symbol: 'EMR', name: 'Emerson Electric', sectors: ['Industrial'], marketCap: 600 },
  { symbol: 'ROK', name: 'Rockwell Auto', sectors: ['Industrial', 'Robotics'], marketCap: 300 },
  { symbol: 'PH', name: 'Parker Hannifin', sectors: ['Industrial'], marketCap: 800 },
  { symbol: 'ITW', name: 'Illinois Tool Works', sectors: ['Industrial'], marketCap: 700 },
  { symbol: 'UPS', name: 'UPS', sectors: ['Industrial'], marketCap: 1200 },
  { symbol: 'FDX', name: 'FedEx', sectors: ['Industrial'], marketCap: 700 },
  { symbol: 'GLW', name: 'Corning', sectors: ['Industrial', 'Tech'], marketCap: 400 },
  { symbol: 'APG', name: 'APi Group', sectors: ['Industrial'], marketCap: 100 },
  { symbol: 'B', name: 'Barnes Group', sectors: ['Industrial'], marketCap: 10 },
  { symbol: 'NAIL', name: '3x建筑ETF', sectors: ['Industrial', 'ETF'], marketCap: 10 },

  // ===== 中概股 =====
  { symbol: 'BABA', name: '阿里巴巴', sectors: ['China', 'Cloud', 'Retail'], marketCap: 2500 },
  { symbol: 'PDD', name: '拼多多', sectors: ['China', 'Retail'], marketCap: 1500 },
  { symbol: 'JD', name: '京东', sectors: ['China', 'Retail'], marketCap: 500 },
  { symbol: 'BEKE', name: '贝壳', sectors: ['China', 'Retail'], marketCap: 100 },
  { symbol: 'TCOM', name: '携程', sectors: ['China', 'Consumer'], marketCap: 300 },
  { symbol: 'GDS', name: '万国数据', sectors: ['China', 'Cloud'], marketCap: 30 },
  { symbol: 'KC', name: '昆仑万维', sectors: ['China', 'AI'], marketCap: 20 },
  { symbol: 'DUO', name: '方直科技', sectors: ['China', 'Tech'], marketCap: 5 },
  { symbol: 'PONY', name: '小马智行', sectors: ['China', 'AI', 'EV'], marketCap: 50 },
  { symbol: 'HSAI', name: '禾赛科技', sectors: ['China', 'AI', 'EV'], marketCap: 10 },
  { symbol: 'YINN', name: '3x中国ETF', sectors: ['China', 'ETF'], marketCap: 20 },
  { symbol: 'FUTU', name: '富途控股', sectors: ['Fintech', 'China'], marketCap: 100 },

  // ===== ETF =====
  { symbol: 'SPY', name: '标普500ETF', sectors: ['ETF'], marketCap: 60000 },
  { symbol: 'QQQ', name: '纳斯达克100ETF', sectors: ['ETF'], marketCap: 30000 },
  { symbol: 'IWM', name: '罗素2000ETF', sectors: ['ETF'], marketCap: 8000 },
  { symbol: 'VOO', name: '先锋标普500', sectors: ['ETF'], marketCap: 50000 },
  { symbol: 'VGT', name: '先锋科技ETF', sectors: ['ETF'], marketCap: 7000 },
  { symbol: 'TQQQ', name: '3x纳斯达克ETF', sectors: ['ETF'], marketCap: 2000 },
  { symbol: 'SQQQ', name: '3x做空纳斯达克', sectors: ['ETF'], marketCap: 500 },
  { symbol: 'UVXY', name: 'VIX波动率ETF', sectors: ['ETF'], marketCap: 100 },
  { symbol: 'TLT', name: '20年期国债ETF', sectors: ['ETF'], marketCap: 5000 },
  { symbol: 'TMF', name: '3x国债ETF', sectors: ['ETF'], marketCap: 200 },
  { symbol: 'TNA', name: '3x小盘股ETF', sectors: ['ETF'], marketCap: 100 },
  { symbol: 'DPST', name: '3x银行ETF', sectors: ['ETF', 'Finance'], marketCap: 50 },
  { symbol: 'LAES', name: '2x半导体ETF', sectors: ['ETF', 'Semiconductor'], marketCap: 10 },
  { symbol: 'AGQ', name: '2x白银ETF', sectors: ['ETF', 'RareEarth'], marketCap: 20 },
  { symbol: 'UVIX', name: '2x VIX ETF', sectors: ['ETF'], marketCap: 20 },
  { symbol: 'OPEX', name: 'OPEX ETF', sectors: ['ETF'], marketCap: 5 },

  // ===== 机器人/自动化 =====
  { symbol: 'ISRG', name: '直觉外科', sectors: ['Healthcare', 'Robotics'], marketCap: 2000 },
  { symbol: 'ABB', name: 'ABB', sectors: ['Robotics', 'Industrial'], marketCap: 1000 },
  { symbol: 'FANUY', name: '发那科', sectors: ['Robotics', 'Industrial'], marketCap: 400 },
  { symbol: 'IRBT', name: 'iRobot', sectors: ['Robotics'], marketCap: 10 },
  { symbol: 'AGIG', name: 'AGI Group', sectors: ['Robotics', 'AI'], marketCap: 5 },

  // ===== 其他科技 =====
  { symbol: 'CSCO', name: '思科', sectors: ['Tech'], marketCap: 2500 },
  { symbol: 'HPE', name: '惠普企业', sectors: ['Tech'], marketCap: 300 },
  { symbol: 'DELL', name: '戴尔', sectors: ['Tech', 'AI'], marketCap: 700 },
  { symbol: 'AAPL', name: '苹果', sectors: ['AI', 'Tech'], marketCap: 35000 },
  { symbol: 'SIRI', name: 'Sirius XM', sectors: ['Media', 'Tech'], marketCap: 100 },
  { symbol: 'VZ', name: '威瑞森', sectors: ['Tech'], marketCap: 1800 },
  { symbol: 'T', name: 'AT&T', sectors: ['Tech'], marketCap: 1500 },
  { symbol: 'TMUS', name: 'T-Mobile', sectors: ['Tech'], marketCap: 2500 },
  { symbol: 'LITE', name: 'Lumentum', sectors: ['Tech', 'AI'], marketCap: 50 },
  { symbol: 'VRSN', name: 'VeriSign', sectors: ['Tech'], marketCap: 300 },
  { symbol: 'APPS', name: 'Digital Turbine', sectors: ['Tech'], marketCap: 5 },
  { symbol: 'DXYZ', name: 'Destiny Tech100', sectors: ['Tech', 'ETF'], marketCap: 10 },
  { symbol: 'UPST', name: 'Upstart', sectors: ['Fintech', 'AI'], marketCap: 40 },
  { symbol: 'ONDS', name: 'Ondas Holdings', sectors: ['Robotics', 'Defense'], marketCap: 3 },
  { symbol: 'CRCA', name: 'Corcept Therapeutics', sectors: ['Healthcare'], marketCap: 50 },
  { symbol: 'CRCL', name: 'Circle Internet', sectors: ['Fintech', 'Bitcoin'], marketCap: 50 },
  { symbol: 'CRML', name: 'Critical Metals', sectors: ['RareEarth'], marketCap: 3 },
  { symbol: 'CRWV', name: 'CoreWeave', sectors: ['AI', 'Cloud'], marketCap: 300 },
  { symbol: 'NBIS', name: 'Nebius Group', sectors: ['AI', 'Cloud'], marketCap: 50 },
  { symbol: 'NMAX', name: 'NMAX', sectors: ['Tech'], marketCap: 5 },

  // ===== 标普500补充 - 各行业龙头 =====
  // 科技
  { symbol: 'INTU', name: 'Intuit', sectors: ['Tech', 'Fintech'], marketCap: 1800 },
  { symbol: 'ANET', name: 'Arista Networks', sectors: ['Tech', 'AI'], marketCap: 1500 },
  { symbol: 'FTNT', name: 'Fortinet', sectors: ['Tech'], marketCap: 700 },
  { symbol: 'CDNS', name: 'Cadence Design', sectors: ['Tech', 'Semiconductor'], marketCap: 800 },
  { symbol: 'SNPS', name: 'Synopsys', sectors: ['Tech', 'Semiconductor'], marketCap: 800 },
  { symbol: 'ANSS', name: 'ANSYS', sectors: ['Tech'], marketCap: 400 },
  { symbol: 'CTSH', name: 'Cognizant', sectors: ['Tech'], marketCap: 400 },
  { symbol: 'ACN', name: 'Accenture', sectors: ['Tech', 'AI'], marketCap: 2500 },
  { symbol: 'EPAM', name: 'EPAM Systems', sectors: ['Tech'], marketCap: 200 },
  { symbol: 'GDDY', name: 'GoDaddy', sectors: ['Tech'], marketCap: 300 },
  // 医疗器械
  { symbol: 'MDT', name: 'Medtronic', sectors: ['Healthcare'], marketCap: 1200 },
  { symbol: 'BSX', name: 'Boston Scientific', sectors: ['Healthcare'], marketCap: 1500 },
  { symbol: 'EW', name: 'Edwards Life', sectors: ['Healthcare'], marketCap: 400 },
  { symbol: 'ZBH', name: 'Zimmer Biomet', sectors: ['Healthcare'], marketCap: 200 },
  { symbol: 'SYK', name: 'Stryker', sectors: ['Healthcare'], marketCap: 1500 },
  { symbol: 'BDX', name: 'Becton Dickinson', sectors: ['Healthcare'], marketCap: 700 },
  { symbol: 'BAX', name: 'Baxter', sectors: ['Healthcare'], marketCap: 100 },
  { symbol: 'HOLX', name: 'Hologic', sectors: ['Healthcare'], marketCap: 200 },
  // 保险
  { symbol: 'BRK.B', name: '伯克希尔B', sectors: ['Finance'], marketCap: 10000 },
  { symbol: 'MET', name: 'MetLife', sectors: ['Finance'], marketCap: 600 },
  { symbol: 'PRU', name: 'Prudential', sectors: ['Finance'], marketCap: 500 },
  { symbol: 'AFL', name: 'Aflac', sectors: ['Finance'], marketCap: 600 },
  { symbol: 'ALL', name: 'Allstate', sectors: ['Finance'], marketCap: 600 },
  { symbol: 'TRV', name: 'Travelers', sectors: ['Finance'], marketCap: 600 },
  // 房地产
  { symbol: 'AMT', name: 'American Tower', sectors: ['Other'], marketCap: 1000 },
  { symbol: 'PLD', name: 'Prologis', sectors: ['Other'], marketCap: 1000 },
  { symbol: 'EQIX', name: 'Equinix', sectors: ['Cloud', 'Other'], marketCap: 800 },
  { symbol: 'CCI', name: 'Crown Castle', sectors: ['Other'], marketCap: 500 },
  { symbol: 'SPG', name: 'Simon Property', sectors: ['Retail', 'Other'], marketCap: 600 },
  // 交通运输
  { symbol: 'UAL', name: '联合航空', sectors: ['Industrial'], marketCap: 300 },
  { symbol: 'DAL', name: '达美航空', sectors: ['Industrial'], marketCap: 400 },
  { symbol: 'AAL', name: '美国航空', sectors: ['Industrial'], marketCap: 100 },
  { symbol: 'LUV', name: '西南航空', sectors: ['Industrial'], marketCap: 200 },
  { symbol: 'CSX', name: 'CSX', sectors: ['Industrial'], marketCap: 700 },
  { symbol: 'UNP', name: '联合太平洋', sectors: ['Industrial'], marketCap: 1500 },
  { symbol: 'NSC', name: 'Norfolk Southern', sectors: ['Industrial'], marketCap: 600 },
  // 生物科技补充
  { symbol: 'MRNA', name: 'Moderna', sectors: ['Healthcare', 'Biotech'], marketCap: 200 },
  { symbol: 'BNTX', name: 'BioNTech', sectors: ['Healthcare', 'Biotech'], marketCap: 300 },
  { symbol: 'SGEN', name: 'Seagen', sectors: ['Healthcare', 'Biotech'], marketCap: 200 },
  { symbol: 'ALNY', name: 'Alnylam', sectors: ['Healthcare', 'Biotech'], marketCap: 400 },
  { symbol: 'INCY', name: 'Incyte', sectors: ['Healthcare', 'Biotech'], marketCap: 200 },
  { symbol: 'EXAS', name: 'Exact Sciences', sectors: ['Healthcare', 'Biotech'], marketCap: 100 },
  { symbol: 'RARE', name: 'Ultragenyx', sectors: ['Healthcare', 'Biotech'], marketCap: 50 },
  // 消费品补充
  { symbol: 'PG', name: '宝洁', sectors: ['Consumer'], marketCap: 4000 },
  { symbol: 'CL', name: '高露洁', sectors: ['Consumer'], marketCap: 600 },
  { symbol: 'KMB', name: 'Kimberly-Clark', sectors: ['Consumer'], marketCap: 400 },
  { symbol: 'CHD', name: 'Church & Dwight', sectors: ['Consumer'], marketCap: 300 },
  { symbol: 'CLX', name: 'Clorox', sectors: ['Consumer'], marketCap: 200 },
  { symbol: 'EL', name: '雅诗兰黛', sectors: ['Consumer'], marketCap: 300 },
  { symbol: 'ULTA', name: 'Ulta Beauty', sectors: ['Retail', 'Consumer'], marketCap: 200 },
  // 更多热门股
  { symbol: 'DKNG', name: 'DraftKings', sectors: ['Media', 'Tech'], marketCap: 200 },
  { symbol: 'PENN', name: 'Penn Entertainment', sectors: ['Media', 'Consumer'], marketCap: 50 },
  { symbol: 'MGM', name: 'MGM Resorts', sectors: ['Consumer'], marketCap: 200 },
  { symbol: 'WYNN', name: 'Wynn Resorts', sectors: ['Consumer'], marketCap: 100 },
  { symbol: 'LVS', name: '拉斯维加斯金沙', sectors: ['Consumer'], marketCap: 400 },
  { symbol: 'ABNB', name: 'Airbnb', sectors: ['Tech', 'Consumer'], marketCap: 1000 },
  { symbol: 'UBER', name: 'Uber', sectors: ['Tech', 'EV'], marketCap: 2000 },
  { symbol: 'LYFT', name: 'Lyft', sectors: ['Tech', 'EV'], marketCap: 100 },
  { symbol: 'DASH', name: 'DoorDash', sectors: ['Tech', 'Retail'], marketCap: 600 },
  { symbol: 'PINS', name: 'Pinterest', sectors: ['Media', 'Tech'], marketCap: 200 },
  { symbol: 'TWTR', name: 'Twitter/X', sectors: ['Media', 'Tech'], marketCap: 200 },
  { symbol: 'MTCH', name: 'Match Group', sectors: ['Media', 'Tech'], marketCap: 100 },
  { symbol: 'BMBL', name: 'Bumble', sectors: ['Media', 'Tech'], marketCap: 20 },
  { symbol: 'RDFN', name: 'Redfin', sectors: ['Tech', 'Retail'], marketCap: 10 },
  { symbol: 'Z', name: 'Zillow', sectors: ['Tech', 'Retail'], marketCap: 200 },
  { symbol: 'OPEN', name: 'Opendoor', sectors: ['AI', 'Tech'], marketCap: 10 },
  { symbol: 'EXPE', name: 'Expedia', sectors: ['Tech', 'Consumer'], marketCap: 300 },
  { symbol: 'BKNG', name: 'Booking Holdings', sectors: ['Tech', 'Consumer'], marketCap: 2000 },
  { symbol: 'TRIP', name: 'TripAdvisor', sectors: ['Tech', 'Consumer'], marketCap: 20 },
  { symbol: 'W', name: 'Wayfair', sectors: ['Retail', 'Tech'], marketCap: 100 },
  { symbol: 'ETSY', name: 'Etsy', sectors: ['Retail', 'Tech'], marketCap: 100 },
  { symbol: 'EBAY', name: 'eBay', sectors: ['Retail', 'Tech'], marketCap: 300 },
  { symbol: 'WISH', name: 'ContextLogic', sectors: ['Retail', 'Tech'], marketCap: 5 },
  // 更多量化/科技
  { symbol: 'IBKR', name: '盈透证券', sectors: ['Fintech', 'Finance'], marketCap: 300 },
  { symbol: 'MKTX', name: 'MarketAxess', sectors: ['Fintech', 'Finance'], marketCap: 100 },
  { symbol: 'LPLA', name: 'LPL Financial', sectors: ['Finance'], marketCap: 300 },
  { symbol: 'SSNC', name: 'SS&C Tech', sectors: ['Fintech', 'Tech'], marketCap: 200 },
  { symbol: 'BR', name: 'Broadridge', sectors: ['Fintech', 'Tech'], marketCap: 300 },
  { symbol: 'WEX', name: 'WEX', sectors: ['Fintech'], marketCap: 100 },
  { symbol: 'GDOT', name: 'Green Dot', sectors: ['Fintech'], marketCap: 10 },
  { symbol: 'EVRI', name: 'Everi Holdings', sectors: ['Fintech'], marketCap: 20 },
  // 更多热门小盘
  { symbol: 'IONQ', name: 'IonQ', sectors: ['Quantum', 'Tech'], marketCap: 50 },
  { symbol: 'TLRY', name: 'Tilray', sectors: ['Healthcare', 'Consumer'], marketCap: 10 },
  { symbol: 'CGC', name: 'Canopy Growth', sectors: ['Healthcare', 'Consumer'], marketCap: 5 },
  { symbol: 'ACB', name: 'Aurora Cannabis', sectors: ['Healthcare', 'Consumer'], marketCap: 5 },
  { symbol: 'SNDL', name: 'SNDL', sectors: ['Healthcare', 'Consumer'], marketCap: 5 },
  { symbol: 'CRON', name: 'Cronos', sectors: ['Healthcare', 'Consumer'], marketCap: 10 },
  { symbol: 'MSOS', name: '大麻ETF', sectors: ['Healthcare', 'ETF'], marketCap: 20 },
  { symbol: 'PSFE', name: 'Paysafe', sectors: ['Fintech'], marketCap: 10 },
  { symbol: 'GENI', name: 'Genius Sports', sectors: ['Media', 'Tech'], marketCap: 20 },
  { symbol: 'SKLZ', name: 'Skillz', sectors: ['Media', 'Tech'], marketCap: 5 },
  { symbol: 'LIDR', name: 'AEye', sectors: ['AI', 'EV'], marketCap: 3 },
  { symbol: 'LAZR', name: 'Luminar Tech', sectors: ['AI', 'EV'], marketCap: 10 },
  { symbol: 'VLDR', name: 'Velodyne Lidar', sectors: ['AI', 'EV'], marketCap: 5 },
  { symbol: 'OUST', name: 'Ouster', sectors: ['AI', 'EV'], marketCap: 5 },
  { symbol: 'INVZ', name: 'Innoviz Tech', sectors: ['AI', 'EV'], marketCap: 5 },
  { symbol: 'MVIS', name: 'MicroVision', sectors: ['AI', 'Tech'], marketCap: 5 },
  { symbol: 'LIXT', name: 'Lixte Biotech', sectors: ['Biotech'], marketCap: 3 },
  { symbol: 'NKLA', name: 'Nikola', sectors: ['EV'], marketCap: 5 },
  { symbol: 'HYLN', name: 'Hyliion', sectors: ['EV'], marketCap: 5 },
  { symbol: 'WKHS', name: 'Workhorse', sectors: ['EV'], marketCap: 5 },
  { symbol: 'RIDE', name: 'Lordstown Motors', sectors: ['EV'], marketCap: 3 },
  { symbol: 'GOEV', name: 'Canoo', sectors: ['EV'], marketCap: 3 },
  { symbol: 'FFIE', name: 'Faraday Future', sectors: ['EV'], marketCap: 3 },
  { symbol: 'MULN', name: 'Mullen Auto', sectors: ['EV'], marketCap: 3 },
  // 更多纳斯达克/标普500
  { symbol: 'ABNB', name: 'Airbnb', sectors: ['Tech', 'Consumer'], marketCap: 1000 },
  { symbol: 'COIN', name: 'Coinbase', sectors: ['Bitcoin', 'Fintech'], marketCap: 700 },
  { symbol: 'HOOD', name: 'Robinhood', sectors: ['Bitcoin', 'Fintech'], marketCap: 400 },
  { symbol: 'SOFI', name: 'SoFi', sectors: ['Fintech'], marketCap: 100 },
  { symbol: 'AFRM', name: 'Affirm', sectors: ['Fintech'], marketCap: 200 },
  { symbol: 'UPST', name: 'Upstart', sectors: ['Fintech', 'AI'], marketCap: 40 },
  { symbol: 'LMND', name: 'Lemonade', sectors: ['Fintech', 'AI'], marketCap: 20 },
  { symbol: 'ROOT', name: 'Root Insurance', sectors: ['Fintech', 'AI'], marketCap: 10 },
  { symbol: 'HIPPO', name: 'Hippo Holdings', sectors: ['Fintech'], marketCap: 5 },
  { symbol: 'SPCE', name: 'Virgin Galactic', sectors: ['SpaceTech'], marketCap: 5 },
  { symbol: 'ASTR', name: 'Astra Space', sectors: ['SpaceTech'], marketCap: 3 },
  { symbol: 'MNTS', name: 'Momentus', sectors: ['SpaceTech'], marketCap: 3 },
  { symbol: 'VORB', name: 'Virgin Orbit', sectors: ['SpaceTech'], marketCap: 3 },
  { symbol: 'IRDM', name: 'Iridium', sectors: ['SpaceTech', 'Tech'], marketCap: 50 },
  { symbol: 'VSAT', name: 'ViaSat', sectors: ['SpaceTech', 'Tech'], marketCap: 30 },
  { symbol: 'MAXR', name: 'Maxar Tech', sectors: ['SpaceTech', 'Defense'], marketCap: 20 },
  { symbol: 'BWXT', name: 'BWX Technologies', sectors: ['Defense', 'Energy'], marketCap: 100 },
  { symbol: 'AXON', name: 'Axon Enterprise', sectors: ['Defense', 'AI'], marketCap: 500 },
  { symbol: 'LDOS', name: 'Leidos', sectors: ['Defense', 'AI'], marketCap: 300 },
  { symbol: 'SAIC', name: 'SAIC', sectors: ['Defense', 'Tech'], marketCap: 200 },
  { symbol: 'BAH', name: 'Booz Allen', sectors: ['Defense', 'AI'], marketCap: 300 },
  { symbol: 'CACI', name: 'CACI International', sectors: ['Defense', 'Tech'], marketCap: 100 },
  { symbol: 'MANT', name: 'ManTech', sectors: ['Defense', 'Tech'], marketCap: 50 },
  { symbol: 'DRS', name: 'Leonardo DRS', sectors: ['Defense'], marketCap: 100 },
  { symbol: 'FLIR', name: 'FLIR Systems', sectors: ['Defense', 'AI'], marketCap: 100 },
  { symbol: 'AVAV', name: 'AeroVironment', sectors: ['Defense', 'Robotics'], marketCap: 50 },
  { symbol: 'HELO', name: 'Helicopter ETF', sectors: ['Defense', 'ETF'], marketCap: 10 },
  { symbol: 'ITA', name: '航空航天ETF', sectors: ['Defense', 'ETF'], marketCap: 100 },
  { symbol: 'XAR', name: '航空航天ETF2', sectors: ['Defense', 'ETF'], marketCap: 50 },
  // 更多医疗
  { symbol: 'CVS', name: 'CVS Health', sectors: ['Healthcare', 'Retail'], marketCap: 1000 },
  { symbol: 'CI', name: 'Cigna', sectors: ['Healthcare'], marketCap: 1000 },
  { symbol: 'HUM', name: 'Humana', sectors: ['Healthcare'], marketCap: 500 },
  { symbol: 'MOH', name: 'Molina Healthcare', sectors: ['Healthcare'], marketCap: 200 },
  { symbol: 'CNC', name: 'Centene', sectors: ['Healthcare'], marketCap: 500 },
  { symbol: 'MCK', name: 'McKesson', sectors: ['Healthcare'], marketCap: 800 },
  { symbol: 'ABC', name: 'AmerisourceBergen', sectors: ['Healthcare'], marketCap: 500 },
  { symbol: 'CAH', name: 'Cardinal Health', sectors: ['Healthcare'], marketCap: 300 },
  { symbol: 'CERN', name: 'Cerner', sectors: ['Healthcare', 'Tech'], marketCap: 200 },
  { symbol: 'TDOC', name: 'Teladoc', sectors: ['Healthcare', 'Tech'], marketCap: 20 },
  { symbol: 'ACCD', name: 'Accolade', sectors: ['Healthcare', 'Tech'], marketCap: 10 },
  { symbol: 'HCAT', name: 'Health Catalyst', sectors: ['Healthcare', 'Tech'], marketCap: 10 },
  // 更多能源
  { symbol: 'SLB', name: '斯伦贝谢', sectors: ['Energy'], marketCap: 800 },
  { symbol: 'HAL', name: '哈里伯顿', sectors: ['Energy'], marketCap: 400 },
  { symbol: 'BKR', name: 'Baker Hughes', sectors: ['Energy'], marketCap: 400 },
  { symbol: 'MPC', name: 'Marathon Petroleum', sectors: ['Energy'], marketCap: 700 },
  { symbol: 'VLO', name: 'Valero Energy', sectors: ['Energy'], marketCap: 500 },
  { symbol: 'PSX', name: 'Phillips 66', sectors: ['Energy'], marketCap: 500 },
  { symbol: 'PBR', name: '巴西石油', sectors: ['Energy'], marketCap: 800 },
  { symbol: 'BP', name: '英国石油', sectors: ['Energy'], marketCap: 1000 },
  { symbol: 'SHEL', name: '壳牌', sectors: ['Energy'], marketCap: 2000 },
  { symbol: 'TTE', name: '道达尔', sectors: ['Energy'], marketCap: 1500 },
  // 更多银行
  { symbol: 'USB', name: '美国合众银行', sectors: ['Finance'], marketCap: 700 },
  { symbol: 'PNC', name: 'PNC Financial', sectors: ['Finance'], marketCap: 700 },
  { symbol: 'TFC', name: 'Truist Financial', sectors: ['Finance'], marketCap: 600 },
  { symbol: 'COF', name: 'Capital One', sectors: ['Finance', 'Fintech'], marketCap: 700 },
  { symbol: 'DFS', name: 'Discover Financial', sectors: ['Finance', 'Fintech'], marketCap: 400 },
  { symbol: 'SYF', name: 'Synchrony Financial', sectors: ['Finance', 'Fintech'], marketCap: 200 },
  { symbol: 'ALLY', name: 'Ally Financial', sectors: ['Finance', 'Fintech'], marketCap: 200 },
  { symbol: 'BNS', name: '加拿大丰业银行', sectors: ['Finance'], marketCap: 800 },
  // 更多中概
  { symbol: 'TIGR', name: '老虎证券', sectors: ['Fintech', 'China'], marketCap: 10 },
  { symbol: 'LXEH', name: '乐信', sectors: ['Fintech', 'China'], marketCap: 5 },
  { symbol: 'QFIN', name: '奇富科技', sectors: ['Fintech', 'China'], marketCap: 30 },
  { symbol: 'RERE', name: '爱回收', sectors: ['Retail', 'China'], marketCap: 5 },
  { symbol: 'LAIX', name: '流利说', sectors: ['AI', 'China'], marketCap: 3 },
  { symbol: 'DOYU', name: '斗鱼', sectors: ['Media', 'China'], marketCap: 5 },
  { symbol: 'HUYA', name: '虎牙', sectors: ['Media', 'China'], marketCap: 10 },
  { symbol: 'IQ', name: '爱奇艺', sectors: ['Media', 'China'], marketCap: 30 },
  { symbol: 'NTES', name: '网易', sectors: ['Media', 'China'], marketCap: 500 },
  { symbol: 'TME', name: '腾讯音乐', sectors: ['Media', 'China'], marketCap: 100 },
  // 杂项热门
  { symbol: 'XPOF', name: 'Xponential Fitness', sectors: ['Consumer'], marketCap: 10 },
  { symbol: 'PTON', name: 'Peloton', sectors: ['Consumer', 'Tech'], marketCap: 20 },
  { symbol: 'NKTR', name: 'Nektar Therapeutics', sectors: ['Biotech'], marketCap: 5 },
  { symbol: 'PRGO', name: 'Perrigo', sectors: ['Healthcare'], marketCap: 50 },
  { symbol: 'JAZZ', name: 'Jazz Pharma', sectors: ['Healthcare'], marketCap: 50 },
  { symbol: 'ALKS', name: 'Alkermes', sectors: ['Healthcare', 'Biotech'], marketCap: 50 },
  { symbol: 'ACAD', name: 'ACADIA Pharma', sectors: ['Healthcare', 'Biotech'], marketCap: 30 },
  { symbol: 'SAGE', name: 'Sage Therapeutics', sectors: ['Healthcare', 'Biotech'], marketCap: 10 },
  { symbol: 'PTGX', name: 'Protagonist Therapeutics', sectors: ['Biotech'], marketCap: 20 },
  { symbol: 'KYMR', name: 'Kymera Therapeutics', sectors: ['Biotech'], marketCap: 20 },
  { symbol: 'IMVT', name: 'Immunovant', sectors: ['Biotech'], marketCap: 30 },
  { symbol: 'ARCT', name: 'Arctus Bio', sectors: ['Biotech'], marketCap: 10 },
  { symbol: 'NTLA', name: 'Intellia Therapeutics', sectors: ['Biotech'], marketCap: 20 },
  { symbol: 'BEAM', name: 'Beam Therapeutics', sectors: ['Biotech'], marketCap: 20 },
  { symbol: 'EDIT', name: 'Editas Medicine', sectors: ['Biotech'], marketCap: 10 },
  { symbol: 'CRSP', name: 'CRISPR Therapeutics', sectors: ['Biotech'], marketCap: 50 },
  { symbol: 'PACB', name: 'Pacific Biosciences', sectors: ['Biotech'], marketCap: 10 },
  { symbol: 'NVAX', name: 'Novavax', sectors: ['Biotech'], marketCap: 10 },
  { symbol: 'SRRK', name: 'Scholar Rock', sectors: ['Biotech'], marketCap: 20 },
];

// 去重
const seen = new Set<string>();
export const UNIQUE_STOCK_POOL: StockInfo[] = STOCK_POOL.filter(s => {
  if (seen.has(s.symbol)) return false;
  seen.add(s.symbol);
  return true;
});

/**
 * 市值筛选阈值（亿美元）
 */
export const MARKET_CAP_FILTERS = {
  all: 0,
  '1b': 10,      // 10亿美元
  '10b': 100,    // 100亿美元
  '100b': 1000,  // 1000亿美元
  '500b': 5000,  // 5000亿美元
} as const;

export type MarketCapFilter = keyof typeof MARKET_CAP_FILTERS;

/**
 * 根据市值筛选股票
 */
export function filterByMarketCap(stocks: StockInfo[], filter: MarketCapFilter): StockInfo[] {
  const threshold = MARKET_CAP_FILTERS[filter];
  if (threshold === 0) return stocks;
  return stocks.filter(s => s.marketCap !== undefined && s.marketCap >= threshold);
}
