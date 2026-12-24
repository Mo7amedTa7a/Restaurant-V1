import { RouterProvider } from "react-router";
import Route from "./Routes/Route";
import { Provider, useDispatch } from "react-redux";
import store from "./Stores/store";
import { Suspense, useEffect } from "react";
import Loader from "./Pages/Loader/Loader";
import { fetchCurrentUser } from "./features/auth/AuthSlice";
import { fetchProducts } from "./apis/FetchProducts";

function AppBootstrap() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(fetchProducts());
    if (localStorage.getItem("fomo_token")) {
      dispatch(fetchCurrentUser());
    }
  }, [dispatch]);

  return null;
}

function App() {
  return (
    <Provider store={store}>
      <AppBootstrap />
      <Suspense fallback={<Loader />}>
        <RouterProvider router={Route} />
      </Suspense>
    </Provider>
  );
}

export default App;
