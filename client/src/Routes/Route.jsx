import { createBrowserRouter } from "react-router";
import { ErrorBoundary } from "react-error-boundary";
import { ErrorFillBack } from "../Components/MenuErrorBundary/MenuErrorBundary";
import { lazy } from "react";

import LayOut from "../LayOut/LayOut";
import SecLayOut from "../LayOut/SecLayOut";
import authMiddleware from "../Middleware/authMiddleware";

const AcountComponent = lazy(() => import("../Acount/Acount"));
const About = lazy(() => import("../Pages/About/About"));
const ContactUs = lazy(() => import("../Pages/Contact/ContactUs"));
const NotFound = lazy(() => import("../Pages/NotFound/NotFound"));
const ProductDetail = lazy(
  () => import("../Pages/ProductDetails/ProductDetail"),
);
const Login = lazy(() => import("../Pages/Login/Login"));
const Cart = lazy(() => import("../Pages/Cart/Cart"));
const Checkout = lazy(() => import("../Pages/Checkout/Checkout"));
const Menu = lazy(() => import("../Pages/Menu/Menu"));
const Register = lazy(() => import("../Pages/Register/Register"));
const Home = lazy(() => import("../Pages/Home/Home"));
const AdminDashboard = lazy(() => import("../Pages/Admin/AdminDashboard"));

const Route = createBrowserRouter([
  {
    path: "/",
    children: [
      {
        Component: LayOut,
        children: [
          {
            index: true,
            Component: Home,
          },
          {
            path: "menu",
            element: (
              <ErrorBoundary FallbackComponent={ErrorFillBack}>
                <Menu />
              </ErrorBoundary>
            ),
          },
          {
            path: "productDetails/:id",
            Component: ProductDetail,
            loader: async () => {
              return { message: "جاري التحميل......" };
            },
          },
          {
            path: "about",
            Component: About,
          },
          {
            path: "contact",
            Component: ContactUs,
          },
          {
            path: "cart",
            Component: Cart,
          },
          {
            path: "checkout",
            Component: Checkout,
          },
          {
            path: "acount",
            Component: AcountComponent,
            middleware: [authMiddleware],
          },
        ],
      },
      {
        path: "admin",
        Component: AdminDashboard,
      },
      {
        Component: SecLayOut,
        children: [
          {
            path: "login",
            Component: Login,
          },
          {
            path: "register",
            Component: Register,
          },
          {
            path: "*",
            Component: NotFound,
          },
        ],
      },
    ],
  },
]);

export default Route;
