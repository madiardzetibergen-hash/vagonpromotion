import { EditorialLandingSections } from "@/components/EditorialLandingSections";
import { HeroTrain3D } from "@/components/HeroTrain3D";
import { JsonLd } from "@/components/JsonLd";
import { MobileSticky, SiteFooter, SiteHeader } from "@/components/SiteChrome";

export default function HomePage() {
  return (
    <>
      <JsonLd />
      <SiteHeader basePath="" />
      <main className="edMain">
        <HeroTrain3D />
        <EditorialLandingSections />
      </main>
      <SiteFooter basePath="" />
      <MobileSticky basePath="" />
    </>
  );
}
