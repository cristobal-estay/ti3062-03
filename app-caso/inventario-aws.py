#!/usr/bin/env python3
"""Inventario en vivo de AWS para el sistema de gestión (se ejecuta en web-03 con cron cada 15 s).

Consulta la API de EC2 con el rol del laboratorio (LabInstanceProfile, sin llaves en el
servidor) y escribe /var/www/html/aws-inventario.json, que el sistema publicado en
Cloudflare Pages lee a través de /api/aws. Las IP /32 de administración se ocultan
parcialmente, como permite la pauta.
"""
import datetime, json, os, re, subprocess, tempfile

REGION = 'us-east-1'
DESTINO = '/var/www/html/aws-inventario.json'


def aws(*args):
    r = subprocess.run(['/snap/bin/aws', '--region', REGION, '--output', 'json', *args],
                       capture_output=True, text=True, timeout=60)
    if r.returncode:
        raise RuntimeError(r.stderr.strip()[:300])
    return json.loads(r.stdout or 'null')


def nombre(o):
    return next((t['Value'] for t in (o.get('Tags') or []) if t['Key'] == 'Name'), '')


def ocultar(cidr):
    m = re.match(r'^(\d+)\.(\d+)\.\d+\.\d+/32$', cidr or '')
    return f'{m.group(1)}.{m.group(2)}.x.x/32' if m else cidr


d = {'generado': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'region': REGION}
try:
    inst = [i for r in aws('ec2', 'describe-instances')['Reservations'] for i in r['Instances']]
    nom_inst = {i['InstanceId']: nombre(i) or i['InstanceId'] for i in inst}
    d['instancias'] = [{
        'id': i['InstanceId'], 'nombre': nombre(i), 'estado': i['State']['Name'], 'tipo': i['InstanceType'],
        'zona': i['Placement']['AvailabilityZone'], 'ipPrivada': i.get('PrivateIpAddress', ''),
        'ipPublica': i.get('PublicIpAddress', ''), 'subred': i.get('SubnetId', ''),
        'securityGroups': ', '.join(g['GroupName'] for g in i.get('SecurityGroups', []))} for i in inst]

    sgs = aws('ec2', 'describe-security-groups')['SecurityGroups']
    nom_sg = {g['GroupId']: g['GroupName'] for g in sgs}

    def reglas(perms):
        out = []
        for p in perms:
            proto = 'Todos' if p['IpProtocol'] == '-1' else p['IpProtocol'].upper()
            fp, tp = p.get('FromPort'), p.get('ToPort')
            puerto = 'Todos' if fp in (None, -1) else (str(fp) if fp == tp else f'{fp}-{tp}')
            origen = ([ocultar(x['CidrIp']) for x in p.get('IpRanges', [])]
                      + [x['CidrIpv6'] for x in p.get('Ipv6Ranges', [])]
                      + [nom_sg.get(x['GroupId'], x['GroupId']) for x in p.get('UserIdGroupPairs', [])])
            out.append({'protocolo': proto, 'puerto': puerto, 'origen': ', '.join(origen)})
        return out

    d['securityGroups'] = [{
        'id': g['GroupId'], 'nombre': g['GroupName'], 'descripcion': g.get('Description', ''), 'vpc': g.get('VpcId', ''),
        'entrada': reglas(g.get('IpPermissions', [])), 'salida': reglas(g.get('IpPermissionsEgress', []))} for g in sgs]
    d['vpcs'] = [{'id': v['VpcId'], 'nombre': nombre(v), 'cidr': v['CidrBlock'], 'predeterminada': v.get('IsDefault', False)}
                 for v in aws('ec2', 'describe-vpcs')['Vpcs']]
    d['subredes'] = [{'id': s['SubnetId'], 'nombre': nombre(s), 'cidr': s['CidrBlock'], 'zona': s['AvailabilityZone'],
                      'vpc': s['VpcId'], 'ipPublicaAuto': s.get('MapPublicIpOnLaunch', False)}
                     for s in aws('ec2', 'describe-subnets')['Subnets']]
    d['tablasRutas'] = [{
        'id': t['RouteTableId'], 'nombre': nombre(t), 'vpc': t['VpcId'],
        'subredes': ', '.join(a.get('SubnetId', 'principal') for a in t.get('Associations', [])),
        'rutas': [{'destino': r.get('DestinationCidrBlock', r.get('DestinationIpv6CidrBlock', '')),
                   'objetivo': r.get('GatewayId') or r.get('NatGatewayId') or r.get('InstanceId') or r.get('NetworkInterfaceId') or '',
                   'estado': r.get('State', '')} for r in t['Routes']]}
        for t in aws('ec2', 'describe-route-tables')['RouteTables']]
    d['volumenes'] = [{'id': v['VolumeId'], 'tamanoGB': v['Size'], 'tipo': v['VolumeType'], 'cifrado': v['Encrypted'],
                       'estado': v['State'], 'instancia': ', '.join(nom_inst.get(a['InstanceId'], a['InstanceId']) for a in v.get('Attachments', []))}
                      for v in aws('ec2', 'describe-volumes')['Volumes']]
    d['snapshots'] = [{'id': s['SnapshotId'], 'descripcion': s.get('Description', ''), 'tamanoGB': s['VolumeSize'],
                       'estado': s['State'], 'fecha': str(s['StartTime'])[:16].replace('T', ' ')}
                      for s in aws('ec2', 'describe-snapshots', '--owner-ids', 'self')['Snapshots']]
except Exception as e:  # el sistema muestra el error en lugar de datos
    d['error'] = str(e)



def cmd(*args):
    try:
        r = subprocess.run(list(args), capture_output=True, text=True, timeout=20)
        return (r.stdout or r.stderr).strip()
    except Exception as e:
        return f'no disponible: {e}'


# Configuración en vivo del servidor web-03 (el script corre como root desde cron)
try:
    sshd = {}
    for linea in cmd('sshd', '-T').splitlines():
        k, _, val = linea.partition(' ')
        if k in ('permitrootlogin', 'passwordauthentication', 'pubkeyauthentication', 'kbdinteractiveauthentication',
                 'authenticationmethods', 'maxauthtries', 'clientaliveinterval', 'clientalivecountmax', 'maxsessions', 'allowgroups'):
            sshd[k] = val
    grupos = []
    for linea in open('/etc/group', encoding='utf-8'):
        g = linea.strip().split(':')
        if len(g) == 4 and g[0].endswith('-03'):
            grupos.append({'grupo': g[0], 'miembros': g[3]})
    sudoers = []
    for n in sorted(os.listdir('/etc/sudoers.d')):
        if n.startswith('.') or n == 'README':
            continue
        reglas = [l.strip() for l in open(os.path.join('/etc/sudoers.d', n), encoding='utf-8') if l.strip() and not l.lstrip().startswith('#')]
        sudoers.append({'archivo': n, 'reglas': reglas})
    cron = []
    for n in sorted(os.listdir('/etc/cron.d')):
        if not n.startswith('.'):
            cron += [f'{n}: {l.strip()}' for l in open(os.path.join('/etc/cron.d', n), encoding='utf-8') if l.strip() and not l.startswith('#') and '=' not in l.split()[0]]
    d['servidor'] = {
        'hostname': cmd('hostname'), 'sistema': cmd('lsb_release', '-ds'), 'kernel': cmd('uname', '-r'),
        'sshd': sshd, 'ufw': cmd('ufw', 'status', 'verbose'), 'grupos': grupos, 'sudoers': sudoers,
        'auditd': cmd('auditctl', '-l'), 'respaldos': cmd('df', '-h', '/respaldos'),
        'luks': cmd('cryptsetup', 'status', 'respaldos'), 'cron': cron,
        'puertos': cmd('ss', '-tlnH'),
    }
except Exception as e:
    d['servidor'] = {'error': str(e)}

fd, tmp = tempfile.mkstemp(dir=os.path.dirname(DESTINO))
with os.fdopen(fd, 'w') as f:
    json.dump(d, f, ensure_ascii=False, indent=1)
os.chmod(tmp, 0o644)
os.replace(tmp, DESTINO)
