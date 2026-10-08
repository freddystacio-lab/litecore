import json, urllib.request, urllib.error, datetime
from pathlib import Path

root = Path(__file__).parent
secrets = json.loads((root / '.runtime-secrets.json').read_text(encoding='utf-8-sig'))
base = 'http://127.0.0.1:3187'
token = None
checks = []

def call(method, path, body=None, expected=200):
    headers = {'Content-Type':'application/json'}
    if token: headers['Authorization'] = 'Bearer '+token
    req = urllib.request.Request(base+path, data=json.dumps(body).encode() if body is not None else None, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            status=res.status; data=json.loads(res.read())
    except urllib.error.HTTPError as e:
        status=e.code; data=json.loads(e.read())
    if status != expected:
        raise RuntimeError(f'{method} {path}: expected {expected}, got {status}, code={data.get("error",{}).get("code")}')
    return data.get('data', data)

def check(name, actual, expected):
    checks.append({'check':name,'actual':actual,'expected':expected,'passed':actual==expected})
    if actual != expected: raise AssertionError(f'{name}: {actual} != {expected}')

try:
    call('GET','/products',expected=401)
    checks.append({'check':'Unauthenticated API denied','passed':True})
    login=call('POST','/auth/login',{'email':'admin@vetlite.local','password':secrets['demo']},expected=200)
    token=login['accessToken']
    cash=call('POST','/cash-sessions/open',{'openingFloatCents':0,'openingNote':'Datos sinteticos: verificacion privada'},201)
    product=call('POST','/products',{'name':'PRODUCTO SINTETICO PORTFOLIO','internalCode':'DEMO-VERIFY-001','salePriceCents':100000,'controlsStock':True,'minimumStock':2},201)
    pid=product['id']
    check('Initial stock',float(product['currentStock']),0.0)
    call('POST','/inventory/stock-in',{'productId':pid,'quantity':10,'reason':'PURCHASE','notes':'Ingreso sintetico de prueba'},201)
    check('Stock after intake',float(call('GET','/products/'+pid)['currentStock']),10.0)
    sale=call('POST','/sales',{'customerName':'CLIENTE SINTETICO DEMO','items':[{'itemType':'PRODUCT','productId':pid,'quantity':2}]},201)
    sid=sale['id']
    check('Draft does not reduce stock',float(call('GET','/products/'+pid)['currentStock']),10.0)
    call('POST','/sales/'+sid+'/confirm',{},200)
    check('Confirmed sale reduces stock',float(call('GET','/products/'+pid)['currentStock']),8.0)
    detail=call('GET','/sales/'+sid)
    check('Sale total cents',detail['totalCents'],200000)
    call('POST','/sales/'+sid+'/payments',{'amountCents':200000,'method':'CASH','notes':'Pago interno sintetico, sin transaccion real'},201)
    detail=call('GET','/sales/'+sid)
    check('Paid cents',detail['paidCents'],200000)
    check('Outstanding balance',detail['balanceCents'],0)
    check('Payment leaves stock unchanged',float(call('GET','/products/'+pid)['currentStock']),8.0)
    dashboard=call('GET','/reports/dashboard')
    check('Dashboard confirmed sales',dashboard['sales']['confirmedCount'],1)
    check('Dashboard sales cents',dashboard['sales']['confirmedTotalCents'],200000)
    check('Dashboard paid cents',dashboard['payments']['activeTotalCents'],200000)
    movements=call('GET','/inventory/products/'+pid+'/movements')
    check('One sale stock movement',sum(m['type']=='SALE_OUT' for m in movements),1)
    report={'timestampUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'source':'current HTTP execution against isolated synthetic database','checks':checks,'productId':pid,'saleId':sid,'dashboard':dashboard,'success':True}
except Exception as e:
    report={'timestampUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'checks':checks,'success':False,'error':str(e)}
(root/'flow-results.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k not in ['dashboard','productId','saleId']},ensure_ascii=False))
raise SystemExit(0 if report['success'] else 1)
