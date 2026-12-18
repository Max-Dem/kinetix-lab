import type { Metadata } from "next";
import { Archive } from "@/components/archive";

export const metadata: Metadata = { title: "Selected work", description: "Six independent explorations in identity, real-time 3D and motion. Browse the Kinetix Lab project archive." };

export default function WorkPage() {
  return <Archive />;
}
