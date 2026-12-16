import { redirect } from "next/navigation";

// Finché c'è un solo immobile, la home porta alla casa demo.
export default function Home() {
  redirect("/i/casa-demo");
}
