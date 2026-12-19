import { useEffect } from "react";
import { fetchProducts } from "../../apis/FetchProducts";
import { useDispatch, useSelector } from "react-redux";

export default function useFetchGetProduct(id) {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector((state) => state.products);

  useEffect(() => {
    if (status === "idle") {
      dispatch(fetchProducts());
    }
  }, [dispatch, status]);

  const selectProduct = items.find((p) => p.id === Number(id));
  const loading = status === "idle" || status === "loading";

  return { selectProduct, loading, error };
}
