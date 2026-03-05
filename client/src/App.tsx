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
import Login from "./pages/Login";
import Register from "./pages/Register";
import ChangePassword from "./pages/ChangePassword";
import SignalScanner from "./pages/SignalScanner";
import BacktestCompare from "./pages/BacktestCompare";
import TestLab from "./pages/TestLab";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/change-password" component={ChangePassword} />
      <Route path="/backtest/new" component={BacktestConfig} />
      <Route path="/backtest/:id" component={BacktestResult} />
      <Route path="/history" component={BacktestHistory} />
      <Route path="/stocks" component={StockPool} />
      <Route path="/signals" component={SignalScanner} />
      <Route path="/compare" component={BacktestCompare} />
      <Route path="/test" component={TestLab} />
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
