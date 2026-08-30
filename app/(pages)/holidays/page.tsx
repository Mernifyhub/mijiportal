import Navbar from "@/components/homepage/Navbar";
import Holidays from "@/components/homepage/navmenu/Holidays";
import TopBar from "@/components/homepage/TopBar";

export const metadata = {
  title: "Holiday Packages",
};

export default function HolidaysPage() {
  return (
    <>
      <TopBar />
      <Navbar />
      <Holidays />
    </>
  );
}