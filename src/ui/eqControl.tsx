import { Card, Space, theme } from 'antd';
import { ChannelEq, EqBand, frequencyToFaderValue, qToFaderValue } from 'soundcraft-ui-connection';
import RoundDisplay, { RoundDisplayMode } from '../components/roundDisplay';
import { useObservable } from '../hooks/useObservable';

function EqBandDisplay({ band }: { band: EqBand }) {
  const { token } = theme.useToken();

  // the displays show the knob position (0..100), not Hz or Q
  const freq = frequencyToFaderValue(useObservable(band.frequency$, 1000)) * 100;
  const q = qToFaderValue(useObservable(band.q$, 1)) * 100;
  const gain = useObservable(band.gain$, 0.5) * 100;

  return (
    <Space orientation="vertical" align="center">
      <div style={{ position: 'relative' }}>
        <RoundDisplay value={freq} min={0} max={100} mode={RoundDisplayMode.Point} displaySize={180} zero={-90} width={150} height={80} valueColor={token.colorSuccessActive} rangeColor={token.colorFillContentHover}/>
        <RoundDisplay value={120-q} min={0} max={120} mode={RoundDisplayMode.CenterBar} displaySize={170} zero={-86} width={80} height={50} valueColor={token.colorWarning} rangeColor={token.colorFillContentHover} style={{ bottom: -8, left: '25%', position: 'absolute' }}/>
      </div>
      <div>Knob 1</div>
      <div>Knob 2</div>
      <RoundDisplay value={gain} min={0} max={100} mode={RoundDisplayMode.Point} displaySize={180} zero={-90} width={150} height={80} valueColor={token.colorError} rangeColor={token.colorFillContentHover}/>
      <div>Knob 3</div>
    </Space>
  );
}

function EqControl({ eq }: { eq: ChannelEq | null }) {
  return (
    <Card title="Parametric EQ" variant="borderless">
      {eq ? (
        <Space size="large">
          {[1, 2, 3, 4].map(band => <EqBandDisplay key={band} band={eq.band(band)} />)}
        </Space>
      ) : (
        'This channel has no parametric EQ.'
      )}
    </Card>
  );
}

export default EqControl;
