import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import WorkoutForm from "./components/features/workout/WorkoutForm";
import { useWorkoutPlanner } from "./hooks/useWorkoutPlanner";

function App() {
  const {
    values,
    setField,
    loading,
    error,
    result,
    handleSubmit,
    handleLoadSample,
  } = useWorkoutPlanner();

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F3EE] text-[#161616]">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-5 py-8 sm:px-8 sm:py-10">
        <Header loading={loading} onLoadSample={handleLoadSample} />

        <main className="flex-1">
          <WorkoutForm
            values={values}
            setField={setField}
            loading={loading}
            error={error}
            result={result}
            onSubmit={handleSubmit}
            onLoadSample={handleLoadSample}
          />
        </main>

        <Footer />
      </div>
    </div>
  );
}

export default App;
