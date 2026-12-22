import sys,unittest,tempfile,json,time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "herdr-app/mods/agent-overview"))
import events as e
class Test(unittest.TestCase):
 def test_events(self):
  with tempfile.TemporaryDirectory() as d:
   f=Path(d)/'data.jsonl'
   rows=[dict(type='assistant',timestamp='2026-01-01T00:00:00Z',message=dict(content=[
     dict(type='thinking',thinking='PRIVATE'),dict(type='tool_use',name='Read',input={'file_path':'/PRIVATE/index.js'}),
     dict(type='tool_use',name='Bash',input={'command':'echo PRIVATE'}),dict(type='text',text='password=PRIVATE')])),
     dict(type='event_msg',timestamp='2026-01-01T00:00:01Z',payload=dict(type='agent_message',phase='commentary',message='Checking filters.')),
     dict(type='event_msg',payload=dict(type='task_complete',last_agent_message='PRIVATE'))]
   f.write_text('broken\n'+'\n'.join(map(json.dumps,rows))+'\n{')
   a=json.dumps(e.activity(f))
   self.assertNotIn('PRIVATE',a)
   self.assertIn('index.js',a)
   self.assertIn('Checking filters',a)
   self.assertEqual(e.activity(f.with_name('missing')),[])
 def test_ambiguity(self):
  self.assertIsNone(e.unique(['a','b']))
  self.assertEqual(e.unique(['one']),'one')
  self.assertFalse(e.safe('Authorization: Bearer abc'))
  self.assertFalse(e.safe('cat /home/user/.env'))
if __name__=='__main__':unittest.main()
