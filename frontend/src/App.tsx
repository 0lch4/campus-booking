import { Route, Routes } from "react-router";
import Layout from "./components/Layout.tsx";
import RequireAdmin from "./components/RequireAdmin.tsx";
import RequireAuth from "./components/RequireAuth.tsx";
import AdminEquipmentPage from "./pages/AdminEquipmentPage.tsx";
import AdminRoomsPage from "./pages/AdminRoomsPage.tsx";
import EquipmentItemPage from "./pages/EquipmentItemPage.tsx";
import EquipmentPage from "./pages/EquipmentPage.tsx";
import LoginPage from "./pages/LoginPage.tsx";
import MyBookingsPage from "./pages/MyBookingsPage.tsx";
import NotFoundPage from "./pages/NotFoundPage.tsx";
import RegisterPage from "./pages/RegisterPage.tsx";
import RoomPage from "./pages/RoomPage.tsx";
import RoomsPage from "./pages/RoomsPage.tsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route element={<RequireAuth />}>
          <Route index element={<RoomsPage />} />
          <Route path="rooms/:roomId" element={<RoomPage />} />
          <Route path="equipment" element={<EquipmentPage />} />
          <Route path="equipment/:itemId" element={<EquipmentItemPage />} />
          <Route path="my-bookings" element={<MyBookingsPage />} />
          <Route element={<RequireAdmin />}>
            <Route path="admin/rooms" element={<AdminRoomsPage />} />
            <Route path="admin/equipment" element={<AdminEquipmentPage />} />
          </Route>
        </Route>
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
