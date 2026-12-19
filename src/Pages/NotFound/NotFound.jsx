import { Link } from "react-router";

const NotFound = () => {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: "24px",
        gap: "16px",
        background: "#0b0a09",
      }}
    >
      <div
        style={{
          fontFamily: "var(--font-display)",
          fontSize: "clamp(72px, 18vw, 130px)",
          fontWeight: 800,
          lineHeight: 1,
          background: "var(--accent-gradient)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        404
      </div>
      <h1 style={{ margin: 0, fontSize: "26px", color: "#faf6f0", fontWeight: 700 }}>
        الصفحة غير موجودة
      </h1>
      <p style={{ margin: 0, color: "#b7ada3", maxWidth: "360px" }}>
        يبدو إن الرابط ده مش موجود، تقدر ترجع للرئيسية أو تتصفح المنيو.
      </p>
      <Link
        to="/"
        style={{
          marginTop: "8px",
          padding: "12px 28px",
          borderRadius: "999px",
          background: "var(--accent-gradient)",
          color: "#0b0a09",
          fontWeight: 800,
          textDecoration: "none",
          boxShadow: "var(--shadow-glow)",
        }}
      >
        الرجوع للرئيسية
      </Link>
    </div>
  );
};

export default NotFound;