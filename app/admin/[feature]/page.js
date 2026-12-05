import { notFound } from "next/navigation";
import PortalPage from "../../portal-page";

const adminFeatures = new Set([
  "pendaftar",
  "verifikasi-berkas",
  "hasil-seleksi",
  "program-studi",
  "jalur-pendaftaran",
  "jadwal-penerimaan",
  "pengumuman"
]);

export default async function AdminFeaturePage({ params }) {
  const { feature } = await params;
  if (!adminFeatures.has(feature)) notFound();
  return <PortalPage />;
}
