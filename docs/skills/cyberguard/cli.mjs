import {readFileSync,statSync} from 'node:fs';
import {review,parseEvidence} from './review.mjs';

try {
  const path=process.argv[2];
  if(process.argv.length!==3) throw Error();
  const file=statSync(path);
  if(!file.isFile()||file.size>16384) throw Error();
  const report=review(parseEvidence(readFileSync(path)));
  console.log(JSON.stringify(report,null,2));
  process.exitCode=report.gaps?2:report.unknown?3:0;
} catch {
  console.error('Invalid review. Supply one sanitized JSON file up to 16 KiB. See SKILL.md.');
  process.exitCode=1;
}
