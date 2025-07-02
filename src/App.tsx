import React, { useState } from 'react';
import Calendar from './components/Calendar';
import Auth from './components/Auth';
import WeekGrid from './components/WeekGrid';
import { User } from 'firebase/auth';

const App: React.FC = () => {
    const [user, setUser] = useState<User | null>(null);

    return (
        <div>
            <h1>My Calendar App</h1>
            <Auth onAuthChange={setUser} />
            {user && <WeekGrid />}
        </div>
    );
};

export default App;