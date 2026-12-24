import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  direction: "rtl",
  palette: {
    mode: "dark",
    primary: {
      main: "#f5820b",
      light: "#ffa82e",
      dark: "#d65b00",
      contrastText: "#0b0a09",
    },
    secondary: {
      main: "#faf6f0",
    },
    background: {
      default: "#0b0a09",
      paper: "#191613",
    },
    text: {
      primary: "#faf6f0",
      secondary: "#b7ada3",
    },
  },

  shape: {
    borderRadius: 14,
  },

  typography: {
    fontFamily: "Cairo, sans-serif",

    h1: {
      fontFamily: "Changa, Cairo, sans-serif",
      fontSize: "2.5rem",
      fontWeight: 800,
    },

    h2: {
      fontFamily: "Changa, Cairo, sans-serif",
      fontSize: "2rem",
      fontWeight: 700,
    },
    body1: {
      fontSize: "1rem",
      lineHeight: 1.6,
    },
    button: {
      textTransform: "none",
      fontSize: "1rem",
      fontWeight: 700,
    },
  },
});

export default theme;
