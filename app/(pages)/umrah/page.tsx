import Navbar from "@/components/homepage/Navbar";
import Umrah from "@/components/homepage/navmenu/Umrah";
import TopBar from "@/components/homepage/TopBar";

export const metadata = {
  title: "Umrah Packages",
};

export default function UmrahPage() {
  return (
    <>
      <TopBar />
      <Navbar />
      <Umrah />
    </>
  );
}