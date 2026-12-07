import PageHeader from "../components/PageHeader";

function StoryPage({ title = "Football Analytics", children }) {
  return (
    <div className="w-[80%] mx-auto font-sans pt-4 pb-6">
      <PageHeader>
        <strong>{title}</strong>
      </PageHeader>
      {children}
    </div>
  );
}

export default StoryPage;
