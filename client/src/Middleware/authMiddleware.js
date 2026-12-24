import { redirect } from "react-router";

const authMiddleware = async () => {
  const token = localStorage.getItem("fomo_token");
  if (!token) {
    throw redirect("/login");
  }
};

export default authMiddleware;
