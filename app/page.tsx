import { Button } from "@/components/ui/button";
import Link from "next/link";

const HomePage = () => {
  return (
    <div>
      HomePage
      <Button render={<Link href="/sign-in" />}>Sign In</Button>
    </div>
  );
};

export default HomePage;
