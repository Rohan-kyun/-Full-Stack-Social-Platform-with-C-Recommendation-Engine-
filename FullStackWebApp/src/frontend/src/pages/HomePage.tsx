import React, { useEffect } from "react";
import { useNavigate } from "react-router";

const Home = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch("http://localhost:3000/isLoggedIn", { credentials: "include" });
        const data = await res.json();
        if (data.loggedIn) {
          navigate("/dashboard");
        } else {
          navigate("/login");
        }
      } catch (err) {
        console.error("Failed to check login status.", err);
        navigate("/login");
      }
    };
    checkStatus();
  }, [navigate]);

  return <div className="min-h-screen bg-gray-50 dark:bg-gray-800">HomePage</div>;
};

export default Home;