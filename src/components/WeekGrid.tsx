import React, { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Button, Typography, Dialog, DialogTitle, DialogContent, DialogActions, TextField, FormControlLabel, Checkbox, Select, MenuItem, InputLabel, FormControl } from '@mui/material';
import { getFirestore, collection, getDocs, addDoc, query, where, deleteDoc, doc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { initializeApp } from 'firebase/app';
import firebaseConfig from '../firebaseConfig';
import dayjs from 'dayjs';

const HOURS = Array.from({ length: 29 }, (_, i) => 8 * 60 + i * 30); // 08:00 - 22:00, din 30 în 30 min
const DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

function formatHour(minutes: number) {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

interface SlotData {
  note: string;
  userId: string;
  visibility: 'public' | 'private';
  allowedEmails?: string[];
  sport: 'tenis' | 'squash' | 'ambele';
}

const WeekGrid: React.FC = () => {
  const [slots, setSlots] = useState<{ [key: string]: SlotData }>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedSlots, setSelectedSlots] = useState<string[]>([]);
  const [lastSelectedSlot, setLastSelectedSlot] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [emailsInput, setEmailsInput] = useState('');
  const [sportInput, setSportInput] = useState<'tenis' | 'squash' | 'ambele'>('tenis');
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const auth = getAuth(app);
  const user = auth.currentUser;
  const [weekStart, setWeekStart] = useState(dayjs().startOf('week').add(1, 'day'));

  useEffect(() => {
    if (user) {
      const fetchSlots = async () => {
        const slotsCol = collection(db, 'tennisSlots');
        const q = query(slotsCol, where('week', '==', weekStart.format('YYYY-MM-DD')));
        const slotsSnap = await getDocs(q);
        const slotsData: { [key: string]: SlotData } = {};
        slotsSnap.forEach(doc => {
          const data = doc.data();
          slotsData[data.slot] = {
            note: data.note || '',
            userId: data.userId,
            visibility: data.visibility || 'public',
            allowedEmails: data.allowedEmails || [],
            sport: data.sport || 'tenis',
          };
        });
        setSlots(slotsData);
      };
      fetchSlots();
    }
  }, [user, weekStart]);

  const canSeeSlot = (slot: SlotData | undefined) => {
    if (!slot) return true;
    if (slot.visibility === 'public') return true;
    if (slot.visibility === 'private' && user && slot.allowedEmails?.includes(user.email || '')) return true;
    if (slot.userId === user?.uid) return true;
    return false;
  };

  const getAllSlotKeys = (): string[] => {
    const keys: string[] = [];
    for (let minutes of HOURS) {
      for (let dayIdx = 0; dayIdx < DAYS.length; dayIdx++) {
        const date = weekStart.add(dayIdx, 'day').format('YYYY-MM-DD');
        keys.push(`${date}_${formatHour(minutes)}`);
      }
    }
    return keys;
  };

  const handleSlotClick = (dayIdx: number, minutes: number, event?: React.MouseEvent<HTMLButtonElement>) => {
    const date = weekStart.add(dayIdx, 'day').format('YYYY-MM-DD');
    const slotKey = `${date}_${formatHour(minutes)}`;
    const slot = slots[slotKey];
    if (!canSeeSlot(slot)) return;
    if (event && (event.ctrlKey || event.detail === 2)) {
      setDialogOpen(true);
      setNoteInput(slot?.note || '');
      setIsPrivate(slot?.visibility === 'private');
      setEmailsInput(slot?.allowedEmails?.join(', ') || '');
      setSportInput(slot?.sport || 'tenis');
      // Nu modific selectedSlots!
    } else if (event && event.shiftKey && lastSelectedSlot) {
      // SHIFT+Click: selectează intervalul doar pe aceeași zi (coloană)
      const [lastDate, lastHour] = lastSelectedSlot.split('_');
      if (lastDate === date) {
        const allDaySlots = HOURS.map(m => `${date}_${formatHour(m)}`);
        const startIdx = allDaySlots.indexOf(lastSelectedSlot);
        const endIdx = allDaySlots.indexOf(slotKey);
        if (startIdx !== -1 && endIdx !== -1) {
          const [from, to] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
          const interval = allDaySlots.slice(from, to + 1);
          setSelectedSlots(prev => Array.from(new Set([...prev, ...interval])));
        }
      } else {
        // Dacă e pe altă zi, selectează doar slotul respectiv
        setSelectedSlots([slotKey]);
      }
      setLastSelectedSlot(slotKey);
    } else {
      // Click simplu: selectează/deselectează slotul pentru selecție multiplă
      setSelectedSlots(prev => {
        const alreadySelected = prev.includes(slotKey);
        setLastSelectedSlot(slotKey);
        return alreadySelected ? prev.filter(s => s !== slotKey) : [...prev, slotKey];
      });
    }
  };

  const openDialogForSelection = () => {
    setDialogOpen(true);
    setNoteInput('');
    setIsPrivate(false);
    setEmailsInput('');
    setSportInput('tenis');
  };

  const handleSave = async () => {
    if (!user || selectedSlots.length === 0) return;
    const visibility = isPrivate ? 'private' : 'public';
    const allowedEmails = isPrivate ? emailsInput.split(',').map(e => e.trim()).filter(Boolean) : [];
    for (const slotKey of selectedSlots) {
      await addDoc(collection(db, 'tennisSlots'), {
        userId: user.uid,
        slot: slotKey,
        week: weekStart.format('YYYY-MM-DD'),
        note: noteInput,
        visibility,
        allowedEmails,
        sport: sportInput,
      });
    }
    setSlots(prev => {
      const updated = { ...prev };
      for (const slotKey of selectedSlots) {
        updated[slotKey] = { note: noteInput, userId: user.uid, visibility, allowedEmails, sport: sportInput };
      }
      return updated;
    });
    setDialogOpen(false);
    setSelectedSlots([]);
    setNoteInput('');
    setIsPrivate(false);
    setEmailsInput('');
    setSportInput('tenis');
  };

  const handleDeleteSlot = async (slotKey: string) => {
    if (!user) return;
    // Caută documentul cu slotKey și userId
    const slotsCol = collection(db, 'tennisSlots');
    const q = query(slotsCol, where('slot', '==', slotKey), where('userId', '==', user.uid), where('week', '==', weekStart.format('YYYY-MM-DD')));
    const slotsSnap = await getDocs(q);
    for (const docSnap of slotsSnap.docs) {
      await deleteDoc(doc(db, 'tennisSlots', docSnap.id));
    }
    setSlots(prev => {
      const updated = { ...prev };
      delete updated[slotKey];
      return updated;
    });
  };

  const renderTable = () => (
    <TableContainer component={Paper}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Oră</TableCell>
            {DAYS.map((day, idx) => (
              <TableCell key={day}>{day}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {HOURS.map(minutes => (
            <TableRow key={minutes}>
              <TableCell>{formatHour(minutes)}</TableCell>
              {DAYS.map((_, dayIdx) => {
                const date = weekStart.add(dayIdx, 'day').format('YYYY-MM-DD');
                const slotKey = `${date}_${formatHour(minutes)}`;
                const slot = slots[slotKey];
                const visible = canSeeSlot(slot);
                const isSelected = selectedSlots.includes(slotKey);
                return (
                  <TableCell key={slotKey} style={{ background: isSelected ? '#bbdefb' : undefined }}>
                    {visible ? (
                      <>
                        <Button
                          variant={slot ? 'contained' : isSelected ? 'contained' : 'outlined'}
                          color={slot ? 'success' : isSelected ? 'primary' : 'primary'}
                          size="small"
                          onClick={e => handleSlotClick(dayIdx, minutes, e)}
                          onDoubleClick={e => handleSlotClick(dayIdx, minutes, { ...e, detail: 2 })}
                          style={{ minWidth: 80, marginRight: slot && slot.userId === user?.uid ? 8 : 0 }}
                        >
                          {slot
                            ? (slot.sport === 'ambele' ? 'Tenis/Squash' : slot.sport.charAt(0).toUpperCase() + slot.sport.slice(1))
                            : isSelected
                              ? 'Selectat'
                              : 'Marchează'}
                        </Button>
                        {slot && slot.userId === user?.uid && (
                          <Button
                            variant="outlined"
                            color="error"
                            size="small"
                            onClick={() => handleDeleteSlot(slotKey)}
                            style={{ minWidth: 40 }}
                          >
                            Eliberează
                          </Button>
                        )}
                      </>
                    ) : (
                      <Typography variant="caption" color="textSecondary">Privat</Typography>
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );

  return (
    <div style={{ maxWidth: '100vw', margin: '0 auto', overflowX: 'auto' }}>
      <Typography variant="h5" align="center" gutterBottom>
        Calendar săptămânal tenis/squash (sloturi de 30 min, selecție multiplă, notițe, vizibilitate, sport)
      </Typography>
      <div style={{ minWidth: 1400 }}>
        {renderTable()}
      </div>
      {selectedSlots.length > 0 && (
        <Button
          variant="outlined"
          color="secondary"
          style={{ margin: '16px 0' }}
          onClick={() => setSelectedSlots([])}
        >
          Renunță la selecție
        </Button>
      )}
      <Dialog open={dialogOpen && selectedSlots.length > 0} onClose={() => { setDialogOpen(false); setSelectedSlots([]); }}>
        <DialogTitle>Adaugă/editează sloturi selectate</DialogTitle>
        <DialogContent>
          <Typography variant="subtitle1" style={{ marginBottom: 8 }}>Alege sportul:</Typography>
          <FormControl component="fieldset" style={{ marginBottom: 16 }}>
            <FormControlLabel
              control={<Checkbox checked={sportInput === 'tenis' || sportInput === 'ambele'} onChange={e => {
                if (e.target.checked && sportInput === 'squash') setSportInput('ambele');
                else if (e.target.checked) setSportInput('tenis');
                else if (sportInput === 'ambele') setSportInput('squash');
              }} />}
              label="Tenis"
            />
            <FormControlLabel
              control={<Checkbox checked={sportInput === 'squash' || sportInput === 'ambele'} onChange={e => {
                if (e.target.checked && sportInput === 'tenis') setSportInput('ambele');
                else if (e.target.checked) setSportInput('squash');
                else if (sportInput === 'ambele') setSportInput('tenis');
              }} />}
              label="Squash"
            />
          </FormControl>
          <FormControlLabel
            control={<Checkbox checked={isPrivate} onChange={e => setIsPrivate(e.target.checked)} />}
            label="Slot privat (doar pentru anumite emailuri)"
          />
          {isPrivate && (
            <TextField
              label="Emailuri permise (separate prin virgulă)"
              value={emailsInput}
              onChange={e => setEmailsInput(e.target.value)}
              fullWidth
              style={{ marginTop: 8 }}
            />
          )}
          <TextField
            label="Notiță (doar pentru mine, opțional)"
            value={noteInput}
            onChange={e => setNoteInput(e.target.value)}
            fullWidth
            style={{ marginTop: 16 }}
            helperText="Notițele sunt vizibile doar pentru tine."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setDialogOpen(false); setSelectedSlots([]); }}>Anulează</Button>
          <Button onClick={handleSave} variant="contained">Salvează</Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default WeekGrid;
