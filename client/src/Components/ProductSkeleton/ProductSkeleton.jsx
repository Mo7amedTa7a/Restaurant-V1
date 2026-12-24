import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Skeleton from "@mui/material/Skeleton";
import Box from "@mui/material/Box";

function ProductSkeleton() {
  return (
    <Card
      sx={{
        width: { xs: "100%", sm: "300px" },
        minHeight: { xs: "136px", sm: "360px" },
        backgroundColor: "#191613",
        border: "1px solid rgba(255, 245, 232, 0.08)",
        borderRadius: "20px",
        display: { xs: "flex", sm: "block" },
        overflow: "hidden",
      }}
    >
      <Skeleton
        variant="rectangular"
        sx={{
          width: { xs: "120px", sm: "100%" },
          height: { xs: "136px", sm: "185px" },
          flexShrink: 0,
          bgcolor: "rgba(255,255,255,0.06)",
        }}
        animation="wave"
      />

      <CardContent sx={{ flex: 1 }}>
        <Skeleton
          variant="text"
          width="65%"
          height={32}
          sx={{ bgcolor: "rgba(255,255,255,0.07)" }}
          animation="wave"
        />
        <Skeleton
          variant="text"
          width="92%"
          height={20}
          sx={{ bgcolor: "rgba(255,255,255,0.05)" }}
          animation="wave"
        />
        <Skeleton
          variant="rounded"
          width="100%"
          height={34}
          sx={{ mt: 1.5, bgcolor: "rgba(245,130,11,0.08)", borderRadius: "12px" }}
          animation="wave"
        />
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            pt: 1.5,
          }}
        >
          <Skeleton
            variant="rounded"
            width={95}
            height={34}
            sx={{ bgcolor: "rgba(245,130,11,0.14)", borderRadius: "999px" }}
            animation="wave"
          />
          <Skeleton
            variant="text"
            width={58}
            height={28}
            sx={{ bgcolor: "rgba(255,255,255,0.06)" }}
            animation="wave"
          />
        </Box>
      </CardContent>
    </Card>
  );
}

export default ProductSkeleton;