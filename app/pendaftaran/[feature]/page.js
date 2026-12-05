import { notFound } from "next/navigation";
import PortalPage from "../../portal-page";

const applicantFeatures = new Set([
  "biodata",
  "riwayat-pendidikan",
  "informasi-keluarga",
  "riwayat-organisasi",
  "pilihan-studi",
  "unggah-berkas",
  "verifikasi-berkas",
  "hasil-seleksi",
  "bukti-pendaftaran"
]);

export default async function ApplicantFeaturePage({ params }) {
  const { feature } = await params;
  if (!applicantFeatures.has(feature)) notFound();
  return <PortalPage />;
}
