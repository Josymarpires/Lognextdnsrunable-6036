import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { Navbar } from "./components/Navbar";
import Dashboard from "./pages/index";
import Logs from "./pages/logs";
import Anomalies from "./pages/anomalies";
import Devices from "./pages/devices";
import Reports from "./pages/reports";
import Query from "./pages/query";
import Settings from "./pages/settings";

function App() {
  return (
    <Provider>
      <div className="min-h-screen bg-[#080b12]">
        <Navbar />
        <main>
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/logs" component={Logs} />
            <Route path="/anomalies" component={Anomalies} />
            <Route path="/devices" component={Devices} />
            <Route path="/reports" component={Reports} />
            <Route path="/query" component={Query} />
            <Route path="/settings" component={Settings} />
          </Switch>
        </main>
      </div>
      {import.meta.env.DEV && <AgentFeedback />}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
