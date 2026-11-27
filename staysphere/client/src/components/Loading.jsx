const Loading = ({ message = 'Loading...' }) => {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-100 border-t-emerald-600 animate-spin" />
      </div>
      <p className="text-gray-500 text-sm font-medium">{message}</p>
    </div>
  );
};

export default Loading;
