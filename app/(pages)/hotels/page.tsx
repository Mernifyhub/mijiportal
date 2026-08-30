import Navbar from "@/components/homepage/Navbar";
import Hotels from "@/components/homepage/navmenu/Hotels";
import TopBar from "@/components/homepage/TopBar";

export const metadata = {
  title: "Hotels",
};

export default function HotelsPage() {
  return (
    <>
      <TopBar />
      <Navbar />
      <Hotels />
    </>
  );
}