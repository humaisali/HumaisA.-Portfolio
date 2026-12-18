import { motion } from "framer-motion";
import { usePortfolio } from "../context/PortfolioContext";
import VengeanceButton from "./VengeanceButton";

export default function About() {
  const { personalInfo, education, site } = usePortfolio();
  const profileDetails = [
    ["Name", personalInfo.name],
    ["Address", personalInfo.location],
    ["Age", personalInfo.age],
    ["Phone", personalInfo.phone],
    ["Nationality", personalInfo.nationality],
    ["Email", personalInfo.email],
    ["Freelance", personalInfo.availability],
    ["Languages", personalInfo.languages],
    ...[
      ["University", personalInfo.university],
      ["Degree", personalInfo.degree],
      ["Semester", personalInfo.semester],
      ["Company", personalInfo.company],
    ].filter(([, value]) => value),
  ];

  return (
    <section id="about" className="relative z-10 overflow-hidden section">
      <div className="px-4 mx-auto max-w-7xl sm:px-4 lg:px-4">

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="flex flex-col items-center mb-12 sm:mb-20"
        >
          <span className="text-[#0A84FF] font-mono text-xs tracking-[0.3em] uppercase mb-3">{site.sectionCaptions.about}</span>
          <h2 className="text-4xl font-black text-white sm:text-5xl"><span className="gradient-text">{site.headings.about}</span></h2>
          <div className="w-20 h-1 mt-4 rounded-full" style={{ background: "linear-gradient(90deg, #0A84FF, #00D4FF)" }} />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          viewport={{ once: true }}
          className="text-white"
        >
          <h2 className="mb-3 text-3xl font-bold sm:text-4xl">I'm {personalInfo.name}</h2>
          <p className="mb-6 text-sm font-medium sm:text-base">
            <span className="text-[#0A84FF]">{personalInfo.headline}</span> based in <span className="text-[#0A84FF]">{personalInfo.location}</span>
          </p>
          <div className="space-y-4 break-words text-sm leading-relaxed text-[#8B949E] sm:text-base">
            <p>{personalInfo.bio}</p>
            {personalInfo.aboutText.filter(Boolean).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </motion.div>

        <div className="mt-8 grid items-start gap-x-12 gap-y-10 border-t border-[#30363D] pt-8 sm:mt-10 sm:pt-10 lg:grid-cols-[fit-content(66.667%)_minmax(0,1fr)]">
          {/* Personal Info */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            viewport={{ once: true }}
            className="flex flex-col min-w-0 text-white"
          >
            <h3 className="mb-6 text-lg font-bold tracking-wide uppercase">{site.aboutLabels.profile}</h3>

            <dl className="mb-10 grid gap-x-12 gap-y-5 text-sm font-normal md:grid-cols-[repeat(2,minmax(0,max-content))] xl:text-base">
              {profileDetails.map(([label, value]) => (
                <div key={label} className="flex flex-col gap-x-2 sm:flex-row">
                  <dt className="shrink-0 text-[#8B949E] sm:w-[5.25rem]">{label}:</dt>
                  <dd className="min-w-0 break-words">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex justify-center lg:justify-start">
              <VengeanceButton href={personalInfo.resume} download variant="outline">
                {site.callsToAction.resume}
              </VengeanceButton>
            </div>
          </motion.div>

          {/* Education */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            viewport={{ once: true }}
            className="flex flex-col min-w-0"
          >
            <h3 className="mb-6 text-lg font-bold tracking-wide text-white uppercase">{site.aboutLabels.education}</h3>
            <div className="ml-2.5 flex flex-col gap-10">
              {education.map((edu, index) => (
                <div key={index} className="relative pl-6 sm:pl-10 border-l-2 border-[#30363D] hover:border-[#0A84FF] transition-colors duration-300">
                  {/* Timeline dot */}
                  <div className="absolute top-0 left-0 w-5 h-5 rounded-full bg-[#101010] border-4 border-[#0A84FF] -translate-x-[11px] mt-1 shadow-[0_0_15px_rgba(10,132,255,0.3)]" />

                  <div className="inline-block mb-3 text-xs sm:text-sm font-semibold tracking-widest text-[#0A84FF]">
                    {edu.year}
                  </div>
                  <h4 className="mb-2 text-xl font-bold leading-tight text-white sm:text-2xl">{edu.degree}</h4>
                  <p className="text-[#8B949E] text-sm sm:text-base font-medium">{edu.school}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
