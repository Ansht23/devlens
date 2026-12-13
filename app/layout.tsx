import "@fontsource-variable/dm-sans";
import "./style.css";
export const metadata = {
  title: "DevLens — GitHub insights",
  description:
    "Explore public GitHub repositories, compare activity and share reports.",
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
