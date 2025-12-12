import { ModeToggle } from "./mode-toggle";
import ciscoLogo from "/cisco.svg";

export function Header() {
  return (
    <header className="border-border/40 bg-background/95 supports-backdrop-filter:bg-background/60 w-full border-b backdrop-blur-sm">
      <div className="container flex h-14 max-w-(--breakpoint-2xl) items-center gap-2">
        <div className="mr-6 flex items-center space-x-2">
          <a href="/">
            <img
              src={ciscoLogo}
              className="mr-2 h-8 w-auto"
              alt="Cisco logo"
            />
          </a>

          <span className="hidden font-bold sm:inline-block">
            Cisco Canvas Inspector
          </span>
        </div>
        <div className="ml-auto"></div>
        <ModeToggle />
      </div>
    </header>
  );
}
