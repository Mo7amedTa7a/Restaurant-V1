import Button from "@mui/material/Button";

export function ErrorFillBack({ error, resetErrorBoundary }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        background: "#0b0a09",
        color: "#faf6f0",
        textAlign: "center",
        padding: "24px",
        gap: "12px",
      }}
    >
      <h2 style={{ fontFamily: "var(--font-display)", color: "#f5820b" }}>
        حصلت مشكلة !
      </h2>
      <p style={{ color: "#b7ada3" }}>{error.message}</p>
      <Button
        variant="contained"
        onClick={resetErrorBoundary}
        sx={{ borderRadius: "999px", px: 4, py: 1.2, fontWeight: 700 }}
      >
        جرّب تاني
      </Button>
    </div>
  );
}
