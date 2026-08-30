import Navbar from "@/components/homepage/Navbar";
import Flights from "@/components/homepage/navmenu/Flights";
import TopBar from "@/components/homepage/TopBar";

export const metadata = {
  title: "Flights",
};

export default function FlightsPage() {
  return (
    <>
      <TopBar />
      <Navbar />
      <Flights />
    </>
  );
}