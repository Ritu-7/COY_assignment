import BottomTabBar from "@/components/BottomTabBar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col h-dvh max-w-md mx-auto relative">
      <main className="flex-1 overflow-hidden">{children}</main>
      <BottomTabBar />
    </div>
  );
}
