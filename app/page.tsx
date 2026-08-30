"use client";

import TopBar from "@/components/homepage/TopBar";
import Navbar from "@/components/homepage/Navbar";
import HeroSection from "@/components/homepage/HeroSection";
import DealsSection from "@/components/homepage/DealsSection";
import DestinationsSection from "@/components/homepage/DestinationsSection";
import WhyChooseUs from "@/components/homepage/WhyChooseUs";
import Testimonials from "@/components/homepage/Testimonials";
import FaqSection from "@/components/homepage/FaqSection";
import Footer from "@/components/homepage/Footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <TopBar />
      <Navbar />
      <HeroSection />
      <DealsSection />
      <DestinationsSection />
      <WhyChooseUs />
      <Testimonials />
      <FaqSection />
      <Footer />
    </div>
  );
}