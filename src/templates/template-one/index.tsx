import { notFound } from "next/navigation";
import ImageShowcase from "./components/image-showcase";
import IntroLoader from "./components/intro-loader";
import AboutView from "./views/about-view";
import WorksView from "./views/works-view";
import Header from "./components/header";
import Footer from "./components/footer";
import { TemplateProps } from "@/types/portfolio";

const TemplateOne = ({
  data,
  basePath,
  subpage,
  isPreview = false,
}: TemplateProps) => {
  const renderPage = () => {
    switch (subpage) {
      case undefined:
        return (
          <main className="w-full">
            {!isPreview && <IntroLoader />}
            <ImageShowcase data={data} />
          </main>
        );

      case "works":
        return <WorksView data={data} />;

      case "about":
        return <AboutView data={data} />;

      default:
        notFound();
    }
  };

  return (
    <div className="min-h-screen bg-[#1B1B1B] text-white">
      <Header
        data={data}
        basePath={basePath}
        subpage={subpage}
        isPreview={isPreview}
      />
      {renderPage()}
      <Footer data={data} />
    </div>
  );
};

export default TemplateOne;
