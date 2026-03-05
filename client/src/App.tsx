import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import BacktestConfig from "./pages/BacktestConfig";
import BacktestResult from "./pages/BacktestResult";
import BacktestHistory from "./pages/BacktestHistory";
import StockPool from "./pages/StockPool";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/backtest/new" component={BacktestConfig} />
      <Route path="/backtest/:id" component={BacktestResult} />
      <Route path="/history" component={BacktestHistory} />
      <Route path="/stocks" component={StockPool} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
