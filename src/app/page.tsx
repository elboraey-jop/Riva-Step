import React from "react";
import { HeroBagRail } from "@/components/HeroBagRail";
import { DepartmentPortal } from "@/components/DepartmentPortal";
import { ShoesFloatingStage } from "@/components/ShoesFloatingStage";
import { BurgundyShowcaseBand } from "@/components/BurgundyShowcaseBand";
import { BagAnatomyEditorial } from "@/components/BagAnatomyEditorial";
import { TrustAndFeedback } from "@/components/TrustAndFeedback";

export default function HomePage() {
  return (
    <div className="flex flex-col w-full overflow-x-clip">
      <HeroBagRail />
      <DepartmentPortal />
      <ShoesFloatingStage />
      <BurgundyShowcaseBand />
      <TrustAndFeedback />
      <BagAnatomyEditorial />
    </div>
  );
}
