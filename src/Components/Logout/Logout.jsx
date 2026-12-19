import { useDispatch } from "react-redux";
import { logout } from "../../features/auth/AuthSlice";
import Swal from "sweetalert2";
import { useNavigate } from "react-router";

import styles from "../../Acount/AcountComponent.module.css";

export default function LogoutButton() {
  const navigate = useNavigate()
  const dispatch = useDispatch();
  const handleLogOut = async () => {
    const result = await Swal.fire({
      title: "متأكد؟",
      text: "عايز تسجّل خروج؟",
      showCancelButton: true,
      confirmButtonText: "نعم، تسجيل الخروج",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#3a3530",
    });
    if (result.isConfirmed) {
      dispatch(logout())
      navigate("/login")
    }
  }

  return <button className={`${styles.menuItem} ${styles.logout}`} onClick={handleLogOut}>تسجيل الخروج</button>;

}
