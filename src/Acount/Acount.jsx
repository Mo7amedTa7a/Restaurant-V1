import {
    PhoneOutlined,
    LocationOnOutlined,
    Person,
} from "@mui/icons-material";

import styles from "./AcountComponent.module.css";
import LogoutButton from "../Components/Logout/Logout";
import { useSelector } from "react-redux";

export default function AcountComponent() {
    const user = useSelector((state) => state.auth.user);
    const userName = user?.userName || "مستخدم";
    const userPhone = user?.userPhoneNumber || "-";

    return (
        <div className={styles.accountPage}>

            {/* Header */}
            <div className={styles.accountHeader}>
                <h6 className={styles.pageTitle}>
                    حسابي
                </h6>

                <h6 className={styles.pageSubtitle}>
                    إدارة بيانات ملفك الشخصي وحسابك
                </h6>
            </div>


            <div className={styles.accountContainer}>

                {/* Sidebar */}
                <div className={styles.sidebar}>

                    <div className={styles.profileImage}>
                        <Person />
                    </div>

                    <h6 className={styles.userName}>
                        {userName}
                    </h6>

                    <h6 className={styles.userEmail} dir="ltr">
                        {userPhone}
                    </h6>


                    <div className={styles.menu}>

                        <button className={`${styles.menuItem} ${styles.active}`}>
                            <Person />
                            الملف الشخصي
                        </button>

                        {/* <button className={styles.menuItem}>
              <ShoppingBagOutlined />
              My Orders
            </button> */}

                        {/* <button className={styles.menuItem}>
              <EditOutlined />
              Edit Profile
            </button> */}

                        <LogoutButton/>

                    </div>

                </div>


                {/* Main Content */}
                <div className={styles.mainContent}>

                    {/* Personal Information */}
                    <div className={styles.infoCard}>

                        <div className={styles.cardHeader}>

                            <div>
                                <h6 className={styles.cardTitle}>
                                    البيانات الشخصية
                                </h6>

                                <h6 className={styles.cardSubtitle}>
                                    بيانات حسابك الشخصية
                                </h6>
                            </div>

                            {/* <button className={styles.editbutton}>
                <EditOutlined />
                Edit
              </button> */}

                        </div>


                        <div className={styles.infoGrid}>

                            <div className={styles.infoItem}>
                                <div className={styles.infoIcon}>
                                    <Person />
                                </div>

                                <div>
                                    <h6 className={styles.infoLabel}>
                                        الاسم بالكامل
                                    </h6>

                                    <h6 className={styles.infoValue}>
                                        {userName}
                                    </h6>
                                </div>
                            </div>

                            <div className={styles.infoItem}>
                                <div className={styles.infoIcon}>
                                    <PhoneOutlined />
                                </div>

                                <div>
                                    <h6 className={styles.infoLabel}>
                                        رقم التليفون
                                    </h6>

                                    <h6 className={styles.infoValue} dir="ltr">
                                        {userPhone}
                                    </h6>
                                </div>
                            </div>


                            <div className={styles.infoItem}>
                                <div className={styles.infoIcon}>
                                    <LocationOnOutlined />
                                </div>

                                <div>
                                    <h6 className={styles.infoLabel}>
                                        العنوان
                                    </h6>

                                    <h6 className={styles.infoValue}>
                                        غير محدد
                                    </h6>
                                </div>
                            </div>

                        </div>

                    </div>


                    {/* Orders */}
                    {/* <Card className={styles.ordersCard}>

            <div className={styles.cardHeader}>

              <div>
                <h6 className={styles.cardTitle}>
                  Recent Orders
                </h6>

                <h6 className={styles.cardSubtitle}>
                  View your latest orders
                </h6>
              </div>

              <button className={styles.viewbutton}>
                View All
              </button>

            </div>


            <div className={styles.order}>

              <div className={styles.orderIcon}>
                <ShoppingBagOutlined />
              </div>

              <div className={styles.orderInfo}>

                <h6 className={styles.orderNumber}>
                  Order #12345
                </h6>

                <h6 className={styles.orderDate}>
                  September 2, 2026
                </h6>

              </div>

              <div className={styles.orderRight}>

                <h6 className={styles.orderPrice}>
                  450 EGP
                </h6>

                <h6 className={styles.completed}>
                  Completed
                </h6>

              </div>

            </div>


            <div className={styles.order}>

              <div className={styles.orderIcon}>
                <ShoppingBagOutlined />
              </div>

              <div className={styles.orderInfo}>

                <h6 className={styles.orderNumber}>
                  Order #12344
                </h6>

                <h6 className={styles.orderDate}>
                  August 28, 2026
                </h6>

              </div>

              <div className={styles.orderRight}>

                <h6 className={styles.orderPrice}>
                  320 EGP
                </h6>

                <h6 className={styles.pending}>
                  Pending
                </h6>

              </div>

            </div>

          </Card> */}

                </div>

            </div>

        </div>
    );
}