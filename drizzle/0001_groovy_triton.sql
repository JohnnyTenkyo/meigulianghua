CREATE TABLE `backtest_jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(128) NOT NULL,
	`strategy` enum('classic','aggressive','conservative','custom') NOT NULL DEFAULT 'classic',
	`buyThreshold` decimal(5,2) NOT NULL DEFAULT '60.00',
	`sellThreshold` decimal(5,2) NOT NULL DEFAULT '40.00',
	`startDate` varchar(12) NOT NULL,
	`endDate` varchar(12) NOT NULL,
	`marketCapFilter` enum('all','1b','10b','100b','500b') NOT NULL DEFAULT 'all',
	`initialCapital` decimal(16,2) NOT NULL DEFAULT '100000.00',
	`positionSize` decimal(5,2) NOT NULL DEFAULT '10.00',
	`status` enum('pending','running','completed','failed') NOT NULL DEFAULT 'pending',
	`progress` int NOT NULL DEFAULT 0,
	`errorMessage` text,
	`totalReturn` decimal(10,4),
	`maxDrawdown` decimal(10,4),
	`winRate` decimal(10,4),
	`sharpeRatio` decimal(10,4),
	`totalTrades` int,
	`benchmarkReturn` decimal(10,4),
	`equityCurve` text,
	`stocksScanned` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `backtest_jobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `backtest_trades` (
	`id` int AUTO_INCREMENT NOT NULL,
	`jobId` int NOT NULL,
	`symbol` varchar(20) NOT NULL,
	`buyDate` varchar(12) NOT NULL,
	`buyPrice` decimal(16,4) NOT NULL,
	`buyScore` decimal(6,2),
	`sellDate` varchar(12),
	`sellPrice` decimal(16,4),
	`sellScore` decimal(6,2),
	`quantity` decimal(16,4) NOT NULL,
	`investAmount` decimal(16,2) NOT NULL,
	`pnl` decimal(16,2),
	`pnlPercent` decimal(10,4),
	`holdingDays` int,
	`status` enum('open','closed') NOT NULL DEFAULT 'open',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `backtest_trades_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `backtest_jobs` ADD CONSTRAINT `backtest_jobs_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `backtest_trades` ADD CONSTRAINT `backtest_trades_jobId_backtest_jobs_id_fk` FOREIGN KEY (`jobId`) REFERENCES `backtest_jobs`(`id`) ON DELETE cascade ON UPDATE no action;