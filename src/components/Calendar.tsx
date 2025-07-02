import React, { useState, useEffect } from 'react';
import { getFirestore, doc, setDoc, getDocs, collection, addDoc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import firebaseConfig from '../firebaseConfig';
import { Button, Modal, Input, Badge, Calendar as AntdCalendar, Typography, TimePicker, List } from 'antd';
import 'antd/dist/reset.css';
import dayjs, { Dayjs } from 'dayjs';

const { Text } = Typography;

interface FreePeriod {
  start: string; // ora de început, ex: "09:00"
  end: string;   // ora de sfârșit, ex: "17:00"
}

const Calendar: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [notes, setNotes] = useState<{ [date: string]: string }>({});
  const [noteInput, setNoteInput] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [calendarValue, setCalendarValue] = useState<Dayjs>(dayjs());
  const [freePeriods, setFreePeriods] = useState<{ [date: string]: FreePeriod[] }>({});
  const [startTime, setStartTime] = useState<Dayjs | null>(null);
  const [endTime, setEndTime] = useState<Dayjs | null>(null);
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const auth = getAuth(app);
  const user = auth.currentUser;

  useEffect(() => {
    if (user) {
      const fetchNotes = async () => {
        const notesCol = collection(db, 'notes', user.uid, 'userNotes');
        const notesSnap = await getDocs(notesCol);
        const notesData: { [date: string]: string } = {};
        notesSnap.forEach(doc => {
          notesData[doc.id] = doc.data().text;
        });
        setNotes(notesData);
      };
      const fetchPeriods = async () => {
        const periodsCol = collection(db, 'freePeriods', user.uid, 'userPeriods');
        const periodsSnap = await getDocs(periodsCol);
        const periodsData: { [date: string]: FreePeriod[] } = {};
        periodsSnap.forEach(doc => {
          const { date, start, end } = doc.data();
          if (!periodsData[date]) periodsData[date] = [];
          periodsData[date].push({ start, end });
        });
        setFreePeriods(periodsData);
      };
      fetchNotes();
      fetchPeriods();
    }
  }, [user]);

  const handleDateSelect = (date: Dayjs) => {
    const key = date.format('YYYY-M-D');
    setCalendarValue(date);
    setSelectedDate(key);
    setNoteInput(notes[key] || '');
    setStartTime(null);
    setEndTime(null);
    setModalOpen(true);
  };

  const handleSaveNote = async () => {
    if (selectedDate && user) {
      const newNotes = { ...notes, [selectedDate]: noteInput };
      setNotes(newNotes);
      await setDoc(doc(db, 'notes', user.uid, 'userNotes', selectedDate), { text: noteInput });
      setModalOpen(false);
    }
  };

  const handleAddPeriod = async () => {
    if (selectedDate && user && startTime && endTime) {
      const period: FreePeriod = {
        start: startTime.format('HH:mm'),
        end: endTime.format('HH:mm'),
      };
      await addDoc(collection(db, 'freePeriods', user.uid, 'userPeriods'), {
        date: selectedDate,
        ...period,
      });
      setFreePeriods(prev => {
        const updated = { ...prev };
        if (!updated[selectedDate]) updated[selectedDate] = [];
        updated[selectedDate].push(period);
        return updated;
      });
      setStartTime(null);
      setEndTime(null);
    }
  };

  const dateCellRender = (value: Dayjs) => {
    const key = value.format('YYYY-M-D');
    return notes[key] ? (
      <Badge status="processing" text="Notiță" />
    ) : freePeriods[key] && freePeriods[key].length > 0 ? (
      <Badge status="success" text="Liber" />
    ) : null;
  };

  if (!user) return null;

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }}>
      <AntdCalendar
        value={calendarValue}
        onSelect={handleDateSelect}
        dateCellRender={dateCellRender}
      />
      <Modal
        title={`Notiță și perioade libere pentru ${selectedDate}`}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
      >
        <div style={{ marginBottom: 16 }}>
          <TimePicker
            value={startTime}
            onChange={setStartTime}
            format="HH:mm"
            placeholder="Ora început"
            style={{ marginRight: 8 }}
          />
          <TimePicker
            value={endTime}
            onChange={setEndTime}
            format="HH:mm"
            placeholder="Ora sfârșit"
            style={{ marginRight: 8 }}
          />
          <Button type="primary" onClick={handleAddPeriod} disabled={!startTime || !endTime}>
            Adaugă perioadă liberă
          </Button>
        </div>
        <div style={{ marginBottom: 16 }}>
          <Input.TextArea
            value={noteInput}
            onChange={e => setNoteInput(e.target.value)}
            rows={4}
            placeholder="Scrie o notiță..."
          />
          {noteInput && (
            <div style={{ marginTop: 8 }}>
              <Text type="secondary">Notiță salvată: {noteInput}</Text>
            </div>
          )}
        </div>
        <List
          header={<b>Perioade libere salvate:</b>}
          dataSource={selectedDate && freePeriods[selectedDate] ? freePeriods[selectedDate] : []}
          renderItem={item => {
            const period = item as FreePeriod;
            return (
              <List.Item>
                {period.start} - {period.end}
              </List.Item>
            );
          }}
          locale={{ emptyText: 'Nicio perioadă liberă salvată.' }}
        />
      </Modal>
    </div>
  );
};

export default Calendar;