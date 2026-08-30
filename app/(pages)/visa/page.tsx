import Navbar from "@/components/homepage/Navbar";
import Visa from "@/components/homepage/navmenu/Visa";
import TopBar from "@/components/homepage/TopBar";

export const metadata = {
  title: "Visa Services",
};

export default function VisaPage() {
  return (
    <>
      <TopBar />
      <Navbar />
      <Visa />
    </>
  );
}