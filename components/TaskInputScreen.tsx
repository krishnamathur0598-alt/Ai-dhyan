
import React, { useState } from 'react';

interface TaskInputScreenProps {
  onCommit: (tasks: string[]) => void;
}

const TaskInputScreen: React.FC<TaskInputScreenProps> = ({ onCommit }) => {
  const [tasks, setTasks] = useState('');

  const handleCommit = () => {
    const taskList = tasks.split('\n').filter(task => task.trim() !== '');
    if (taskList.length > 0) {
      onCommit(taskList);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center text-center h-full p-8 bg-black">
      <div className="w-full">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center mx-auto mb-4">
          <span className="text-4xl">📝</span>
        </div>
        <h1 className="text-3xl font-bold text-white">Daily Commitments</h1>
        <p className="text-gray-400 mt-2">Enter your tasks for tomorrow. One per line.</p>
      </div>
      
      <textarea
        className="w-full h-48 my-6 p-4 bg-gray-900/70 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"
        placeholder="- Finish the project report&#10;- Go for a 30-minute run&#10;- Read 1 chapter of a book"
        value={tasks}
        onChange={(e) => setTasks(e.target.value)}
      />

      <div className="mt-auto w-full">
        <button
          onClick={handleCommit}
          disabled={!tasks.trim()}
          className="w-full py-3 bg-blue-600 rounded-lg text-white font-semibold shadow-lg hover:bg-blue-700 transition disabled:bg-gray-700 disabled:cursor-not-allowed"
          aria-label="Commit for Tomorrow"
        >
          Commit for Tomorrow
        </button>
      </div>
    </div>
  );
};

export default TaskInputScreen;
