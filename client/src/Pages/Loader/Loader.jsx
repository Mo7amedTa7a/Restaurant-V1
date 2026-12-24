function Loader() {
  return (
    <div
      style={{
        width: "100%",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "#0b0a09",
        gap: "20px",
      }}
    >
      <div
        style={{
          padding: "20px 30px",
          borderRadius: "24px",
          background: "radial-gradient(circle, rgba(245,130,11,0.16), transparent 70%)",
          animation: "emberFloat 2.2s ease-in-out infinite",
        }}
      >
        <img style={{ width: "180px", display: "block" }} src="/fomo-logo.svg" alt="لوجو FOMO" />
      </div>

      <div
        style={{
          width: "150px",
          height: "4px",
          borderRadius: "999px",
          background: "rgba(255,255,255,0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            background: "linear-gradient(90deg, transparent, #f5820b, #ffa82e, transparent)",
            backgroundSize: "200% 100%",
            animation: "emberShimmer 1.3s linear infinite",
          }}
        />
      </div>
      <span style={{ color: "#b7ada3", fontSize: "14px", fontWeight: 600 }}>
        بنجهزلك المنيو...
      </span>
    </div>
  );
}

export default Loader;
