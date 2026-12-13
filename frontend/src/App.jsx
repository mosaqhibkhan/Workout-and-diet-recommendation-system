import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import WorkoutForm from "./components/features/workout/WorkoutForm";

function App() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE] text-[#161616]">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-10 sm:px-8 sm:py-12">
        <Header />

        <main className="flex-1">
          <WorkoutForm />
        </main>

        <Footer />
      </div>
    </div>
  );
}

export default App;
