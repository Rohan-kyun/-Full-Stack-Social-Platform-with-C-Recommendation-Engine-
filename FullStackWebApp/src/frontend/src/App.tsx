import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import DashboardPage from "./pages/DashboardPage";
import ContentDetailPage from "./pages/ContentDetailPage";
import ProfilePage from "./pages/ProfilePage";
import SearchResults from "./components/search/SearchResults";
import ThreadPage from "./pages/ThreadPage";
import MessagingPage from "./pages/MessagingPage";
import DiscoverPage from "./pages/DiscoverPage";
import AdminPage from "./pages/AdminPage";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/content/:contentId" element={<ContentDetailPage />} />
        <Route path="/thread/:threadId" element={<ThreadPage />} />
        <Route path="/profile/:username" element={<ProfilePage />} />
        <Route path="/search" element={<SearchResults />} />
        <Route path="/messages/:username?" element={<MessagingPage />} />
        <Route path="/discover" element={<DiscoverPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<h1>Not Found</h1>} />
      </Routes>
    </Router>
  );
}

export default App;
