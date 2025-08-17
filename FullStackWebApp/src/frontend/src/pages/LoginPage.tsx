import LoginForm from '../components/auth/LoginForm';
import { useNavigate } from "react-router";
import { useState, useEffect } from 'react';


const LoginPage = () => {


  const navigate = useNavigate();
  
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(`http://localhost:3000/isLoggedIn`, { credentials: "include" });
        const data = await res.json();
        if (data.loggedIn === true) {
          navigate("/dashboard");
        }
      } catch (error) {
        console.error("Error checking login status:", error);
      }
    };
    checkStatus();
  }, [navigate]);



  return (
    <div className="container mx-auto px-4 py-12">
      <LoginForm />
    </div>
  );
};

export default LoginPage;
